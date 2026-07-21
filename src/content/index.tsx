import { createRoot, type Root } from "react-dom/client";

import overlayStyles from "./overlay.css?inline";
import {
  OverlayApp,
  type OverlayAppProps,
  type SavedWords,
} from "./OverlayApp";
import { NativeCaptionController } from "./native-caption-controller";
import { errorMessage, sendBackgroundMessage } from "../messaging/runtime";
import {
  isWordToken,
  normalizeForComparison,
  tokenizeSpanish,
} from "../lib/text";
import { getSettings } from "../settings/settings-store";
import { ChromeTranslator } from "../translation/chrome-translator";
import { TranslationQueue } from "../translation/translation-queue";
import type {
  CaptionCue,
  CaptionTrackState,
  ContentRequest,
  OverlayState,
  UserSettings,
  VocabularyEntry,
} from "../types";
import {
  getVideoId,
  YouTubeCaptionAdapter,
} from "../youtube/youtube-caption-adapter";
import { YOUTUBE_SELECTORS } from "../youtube/selectors";

class PinSpanishContentController {
  private translator = new ChromeTranslator();
  private queue = new TranslationQueue(this.translator);
  private adapter: YouTubeCaptionAdapter;
  private settings: UserSettings = {
    enabled: false,
    showEnglish: true,
    subtitleSize: "medium",
  };
  private state: OverlayState = { enabled: false, status: "off" };
  private currentSession = "initial";
  private subtitle: OverlayAppProps["subtitle"] = null;
  private savedWords: SavedWords = {};
  private host: HTMLElement | null = null;
  private root: Root | null = null;
  private mountTimer: number | null = null;
  private translatorReady = false;
  private trackState: CaptionTrackState = "unknown";
  private transcriptStatus: "idle" | "loading" | "ready" | "error" = "idle";
  private transcriptAutomatic = false;
  private currentCue: CaptionCue | null = null;
  private nativeCaptions = new NativeCaptionController();

  constructor() {
    this.adapter = new YouTubeCaptionAdapter({
      onCue: (cue) => this.handleCue(cue),
      onNavigation: (videoId) => this.handleRoute(videoId),
      onSeek: () => this.startSession(`${getVideoId() ?? "video"}:seek`),
      onTrackState: (trackState) => this.updateTrackState(trackState),
      onTranscriptStatus: (status, automatic) =>
        this.updateTranscriptStatus(status, automatic),
    });
  }

  async start(): Promise<void> {
    const [settings] = await Promise.all([
      getSettings(),
      this.loadSavedWords(),
    ]);
    this.settings = settings;
    this.state = {
      enabled: this.settings.enabled,
      status: this.settings.enabled ? "checking" : "off",
    };
    this.currentSession = getVideoId() ?? "no-video";
    this.queue.beginSession(this.currentSession);
    this.adapter.start();
    this.adapter.setEnabled(this.settings.enabled);
    this.syncNativeCaptions();
    if (getVideoId()) this.ensureMounted();
    this.mountTimer = window.setInterval(() => this.ensureMounted(), 1000);
    chrome.storage.onChanged.addListener(this.handleStorageChange);
    chrome.runtime.onMessage.addListener(this.handleRuntimeMessage);
    window.addEventListener("pagehide", this.stop, { once: true });
    this.render();
    if (this.settings.enabled && getVideoId()) await this.checkAvailability();
  }

  private stop = (): void => {
    this.nativeCaptions.restore();
    this.adapter.stop();
    this.translator.destroy();
    this.queue.beginSession("stopped");
    if (this.mountTimer !== null) window.clearInterval(this.mountTimer);
    chrome.storage.onChanged.removeListener(this.handleStorageChange);
    chrome.runtime.onMessage.removeListener(this.handleRuntimeMessage);
    this.root?.unmount();
    this.host?.remove();
    this.root = null;
    this.host = null;
  };

  private handleRuntimeMessage = (
    request: ContentRequest,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void,
  ): boolean => {
    if (request.type === "overlay:get-state") {
      sendResponse({ ok: true, state: this.state });
      return false;
    }
    if (request.type === "overlay:settings-updated") {
      void this.applySettings(request.settings).then(() =>
        sendResponse({ ok: true, state: this.state }),
      );
      return true;
    }
    return false;
  };

  private handleStorageChange = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string,
  ): void => {
    if (areaName !== "local") return;
    if (changes.vocabularyRevision) {
      void this.loadSavedWords().then(() => this.render());
    }
    if (changes.enabled || changes.showEnglish || changes.subtitleSize) {
      void getSettings().then((settings) => this.applySettings(settings));
    }
  };

  private async applySettings(settings: UserSettings): Promise<void> {
    const previous = this.settings;
    const settingsUnchanged =
      previous.enabled === settings.enabled &&
      previous.showEnglish === settings.showEnglish &&
      previous.subtitleSize === settings.subtitleSize;
    const wasEnabled = previous.enabled;
    this.settings = settings;
    if (settingsUnchanged) {
      this.render();
      return;
    }
    if (!settings.enabled) {
      this.adapter.setEnabled(false);
      this.nativeCaptions.restore();
      this.translator.destroy();
      this.translatorReady = false;
      this.subtitle = null;
      this.queue.beginSession("disabled");
      this.setState({ enabled: false, status: "off" });
      return;
    }
    if (!getVideoId()) {
      this.adapter.setEnabled(false);
      this.setState({ enabled: false, status: "off" });
      return;
    }
    this.adapter.setEnabled(true);
    this.syncNativeCaptions();
    this.setState({ ...this.state, enabled: true });
    if (!wasEnabled || !this.translatorReady) await this.checkAvailability();
    this.render();
  }

  private async checkAvailability(): Promise<void> {
    if (!this.translator.isSupported()) {
      this.setState({ enabled: true, status: "unsupported" });
      return;
    }
    this.setState({ enabled: true, status: "checking" });
    try {
      const availability = await this.translator.availability();
      if (availability === "unavailable") {
        this.setState({ enabled: true, status: "unavailable" });
      } else if (availability === "available") {
        await this.createTranslator(availability);
      } else {
        this.setState({ enabled: true, status: "needs_activation" });
      }
    } catch (error) {
      this.setState({
        enabled: true,
        status: "error",
        detail: errorMessage(error),
      });
    }
  }

  private activate = async (): Promise<void> => {
    this.setState({ enabled: true, status: "checking" });
    try {
      const availability = await this.translator.availability();
      if (availability === "unavailable") {
        this.setState({ enabled: true, status: "unavailable" });
        return;
      }
      await this.createTranslator(availability);
    } catch (error) {
      this.translatorReady = false;
      this.setState({
        enabled: true,
        status: "error",
        detail: errorMessage(error),
      });
    }
  };

  private async createTranslator(
    availability: "available" | "downloadable" | "downloading",
  ): Promise<void> {
    if (availability === "downloadable" || availability === "downloading") {
      this.setState({
        enabled: true,
        status: "downloading",
        downloadProgress: 0,
      });
    }
    await this.translator.create((progress) => {
      this.setState({
        enabled: true,
        status: "downloading",
        downloadProgress: progress,
      });
    });
    this.translatorReady = true;
    const currentCue = this.currentCue;
    this.startSession(getVideoId() ?? "video");
    if (currentCue) this.handleCue(currentCue);
    else this.applyTrackStatus();
  }

  private startSession(seed: string): void {
    this.currentSession = `${seed}:${Date.now()}`;
    this.queue.beginSession(this.currentSession);
    this.subtitle = null;
    this.currentCue = null;
    if (this.settings.enabled && this.translatorReady) this.applyTrackStatus();
    this.render();
  }

  private handleRoute(videoId: string | null): void {
    if (!videoId) {
      this.adapter.setEnabled(false);
      this.nativeCaptions.restore();
      this.queue.beginSession("non-video");
      this.translator.destroy();
      this.translatorReady = false;
      this.subtitle = null;
      this.root?.unmount();
      this.host?.remove();
      this.root = null;
      this.host = null;
      this.setState({ enabled: false, status: "off" });
      return;
    }

    this.transcriptStatus = "idle";
    this.transcriptAutomatic = false;
    this.adapter.setEnabled(this.settings.enabled);
    this.syncNativeCaptions();
    this.startSession(videoId);
    this.ensureMounted();
    if (this.settings.enabled && !this.translatorReady) {
      void this.checkAvailability();
    }
  }

  private updateTrackState(state: CaptionTrackState): void {
    this.trackState = state;
    if (this.settings.enabled && this.translatorReady) this.applyTrackStatus();
  }

  private updateTranscriptStatus(
    status: "loading" | "ready" | "error",
    automatic: boolean,
  ): void {
    this.transcriptStatus = status;
    this.transcriptAutomatic = automatic;
    if (this.settings.enabled && this.translatorReady) this.applyTrackStatus();
  }

  private applyTrackStatus(): void {
    if (this.trackState === "no_spanish_transcript") {
      this.setState({ enabled: true, status: "no_spanish_transcript" });
      return;
    }
    if (this.trackState === "spanish_transcript") {
      if (this.transcriptStatus === "error") {
        this.setState({
          enabled: true,
          status: "transcript_error",
          detail: this.transcriptAutomatic
            ? "YouTube provides Spanish auto-generated subtitles, but PinSpanish could not read them. Reload the video and try again."
            : "YouTube provides Spanish subtitles, but PinSpanish could not read them. Reload the video and try again.",
        });
      } else if (this.transcriptStatus === "ready") {
        this.setState({ enabled: true, status: "ready" });
      } else {
        this.setState({ enabled: true, status: "transcript_loading" });
      }
      return;
    }
    this.setState({ enabled: true, status: "ready" });
  }

  private handleCue(cue: CaptionCue): void {
    if (!this.settings.enabled) return;
    this.currentCue = cue;
    const info = this.adapter.getInfo();
    this.subtitle = {
      english: "",
      spanish: cue.text,
      videoId: cue.videoId,
      videoTitle: info.title || document.title.replace(/\s+- YouTube$/u, ""),
      timestamp: cue.startTime,
    };
    this.render();
    this.setState({ enabled: true, status: "ready" });
  }

  private translateSelection = async (spanish: string): Promise<string> => {
    if (!this.settings.enabled || !this.translatorReady) {
      throw new Error("Start translation to translate this selection.");
    }
    const result = await this.queue.request(spanish, this.currentSession);
    if (result.kind === "translated") return result.text;
    if (result.kind === "error") throw new Error(result.error);
    throw new Error("The selection changed before it was translated.");
  };

  private async loadSavedWords(): Promise<void> {
    try {
      const response = await sendBackgroundMessage({ type: "vocabulary:list" });
      if (!response.ok || !Array.isArray(response.data)) return;
      const savedWords: Record<string, string> = {};
      for (const entry of response.data) {
        if (tokenizeSpanish(entry.spanish).filter(isWordToken).length !== 1) {
          continue;
        }
        const key = normalizeForComparison(entry.spanish);
        if (!(key in savedWords)) {
          savedWords[key] = entry.englishExpression ?? "";
        }
      }
      this.savedWords = savedWords;
    } catch {
      this.savedWords = {};
    }
  }

  private rememberSavedWord(entry: VocabularyEntry): void {
    if (tokenizeSpanish(entry.spanish).filter(isWordToken).length !== 1) return;
    const key = normalizeForComparison(entry.spanish);
    this.savedWords = {
      ...this.savedWords,
      [key]: entry.englishExpression ?? "",
    };
  }

  private ensureMounted(): void {
    if (!getVideoId()) return;
    const player = document.querySelector<HTMLElement>(
      YOUTUBE_SELECTORS.player,
    );
    if (!player) return;
    this.syncNativeCaptions(player);
    if (this.host && this.host.parentElement === player) {
      this.positionHost(player);
      return;
    }
    this.root?.unmount();
    this.host?.remove();

    const host = document.createElement("div");
    host.id = "pinspanish-overlay-host";
    host.style.left = "50%";
    host.style.right = "auto";
    host.style.transform = "translateX(-50%)";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = overlayStyles;
    const mountPoint = document.createElement("div");
    shadow.append(style, mountPoint);
    player.append(host);
    this.host = host;
    this.root = createRoot(mountPoint);
    this.positionHost(player);
    this.render();
  }

  private syncNativeCaptions(player?: HTMLElement): void {
    const activePlayer =
      player ?? document.querySelector<HTMLElement>(YOUTUBE_SELECTORS.player);
    if (!this.settings.enabled || !getVideoId() || !activePlayer) {
      this.nativeCaptions.restore();
      return;
    }
    this.nativeCaptions.hide(activePlayer);
  }

  private positionHost(player: HTMLElement): void {
    if (!this.host) return;
    const playerRect = player.getBoundingClientRect();
    const captionTops = Array.from(
      player.querySelectorAll<HTMLElement>(YOUTUBE_SELECTORS.captionWindow),
    )
      .map((caption) => caption.getBoundingClientRect())
      .filter((rect) => rect.height > 0 && rect.width > 0)
      .map((rect) => rect.top);
    const nativeCaptionTop = Math.min(...captionTops);
    const preferredBottom = Number.isFinite(nativeCaptionTop)
      ? playerRect.bottom - nativeCaptionTop + 10
      : 62;
    const safeBottom = Math.max(
      62,
      Math.min(preferredBottom, playerRect.height * 0.48),
    );
    this.host.style.bottom = `${Math.round(safeBottom)}px`;
  }

  private setState(state: OverlayState): void {
    this.state = state;
    this.render();
  }

  private render(): void {
    this.root?.render(
      <OverlayApp
        settings={this.settings}
        savedWords={this.savedWords}
        state={this.state}
        subtitle={this.subtitle}
        onActivate={this.activate}
        onTranslateSelection={this.translateSelection}
        onSave={async (draft) => {
          const response = await sendBackgroundMessage({
            type: "vocabulary:save",
            draft,
          });
          if (
            !response.ok ||
            typeof response.data !== "object" ||
            response.data === null ||
            Array.isArray(response.data) ||
            !("status" in response.data)
          ) {
            throw new Error(
              response.ok ? "Could not save this item." : response.error,
            );
          }
          this.rememberSavedWord(response.data.entry);
          this.render();
          return response.data;
        }}
      />,
    );
  }
}

void new PinSpanishContentController().start();
