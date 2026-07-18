import type { CaptionCue, CaptionTrackState, YouTubeTrackInfo } from "../types";
import { stableHash } from "../lib/text";
import { CaptionStabilizer } from "./caption-stabilizer";
import {
  findTranscriptCue,
  isSpanishLanguage,
  loadDirectYouTubeTranscript,
  loadYouTubeTranscript,
  selectSpanishTrack,
  spanishTrackCandidates,
  type TranscriptCue,
} from "./transcript";
import {
  YOUTUBE_BRIDGE_EVENT,
  YOUTUBE_BRIDGE_SOURCE,
  YOUTUBE_CONTROL_EVENT,
  YOUTUBE_RESTORE_EVENT,
  YOUTUBE_SELECTORS,
} from "./selectors";

export interface YouTubeCaptionAdapterCallbacks {
  onCue(cue: CaptionCue): void;
  onNavigation(videoId: string | null): void;
  onTrackState(state: CaptionTrackState, info: YouTubeTrackInfo): void;
  onTranscriptStatus(
    status: "loading" | "ready" | "error",
    automatic: boolean,
  ): void;
  onSeek(): void;
}

export function getVideoId(url = location.href): string | null {
  try {
    return new URL(url).searchParams.get("v");
  } catch {
    return null;
  }
}

export function classifyTrack(info: YouTubeTrackInfo): CaptionTrackState {
  if (isSpanishLanguage(info.activeLanguage) && info.captionsVisible) {
    return "spanish_active";
  }
  const spanishTrack = selectSpanishTrack(info.captionTracks);
  if (spanishTrack?.baseUrl) return "spanish_transcript";
  if (!spanishTrack) return "no_spanish_transcript";
  return "unknown";
}

export class YouTubeCaptionAdapter {
  private playerObserver: MutationObserver | null = null;
  private discoveryTimer: number | null = null;
  private transcriptTimer: number | null = null;
  private attachedPlayer: Element | null = null;
  private attachedVideo: HTMLVideoElement | null = null;
  private enabled = false;
  private transcript: TranscriptCue[] = [];
  private transcriptKey = "";
  private lastTranscriptCue = "";
  private transcriptAbort: AbortController | null = null;
  private fallbackErrorTimer: number | null = null;
  private currentInfo: YouTubeTrackInfo = {
    videoId: getVideoId(),
    title: document.title.replace(/\s+- YouTube$/u, ""),
    activeLanguage: null,
    captionTracks: [],
    captionsVisible: false,
    currentTime: 0,
  };
  private stabilizer: CaptionStabilizer;

  constructor(private readonly callbacks: YouTubeCaptionAdapterCallbacks) {
    this.stabilizer = new CaptionStabilizer(callbacks.onCue);
  }

  start(): void {
    window.addEventListener("message", this.handleBridgeMessage);
    window.addEventListener("yt-navigate-finish", this.handleNavigation);
    window.addEventListener("popstate", this.handleNavigation);
    this.discoveryTimer = window.setInterval(() => this.attachPlayer(), 1000);
    this.transcriptTimer = window.setInterval(
      () => this.emitTranscriptCue(),
      180,
    );
    this.attachPlayer();
  }

  stop(): void {
    this.restoreNativeCaptionState();
    window.removeEventListener("message", this.handleBridgeMessage);
    window.removeEventListener("yt-navigate-finish", this.handleNavigation);
    window.removeEventListener("popstate", this.handleNavigation);
    if (this.discoveryTimer !== null) window.clearInterval(this.discoveryTimer);
    if (this.transcriptTimer !== null)
      window.clearInterval(this.transcriptTimer);
    this.discoveryTimer = null;
    this.transcriptTimer = null;
    this.clearTranscript();
    this.detachPlayer();
    this.stabilizer.reset();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.restoreNativeCaptionState();
      this.clearTranscript();
      this.stabilizer.reset();
      return;
    }
    void this.ensureTranscript(this.currentInfo);
  }

  getInfo(): YouTubeTrackInfo {
    return this.currentInfo;
  }

  private attachPlayer(): void {
    const player = document.querySelector(YOUTUBE_SELECTORS.player);
    if (!player) {
      if (this.attachedPlayer && !this.attachedPlayer.isConnected) {
        this.detachPlayer();
      }
      return;
    }
    if (player === this.attachedPlayer) return;
    this.detachPlayer();
    this.attachedPlayer = player;
    this.playerObserver = new MutationObserver(() => this.captureCue());
    this.playerObserver.observe(player, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    const video = player.querySelector<HTMLVideoElement>(
      YOUTUBE_SELECTORS.video,
    );
    if (video) {
      this.attachedVideo = video;
      video.addEventListener("seeking", this.handleSeek);
    }
    this.captureCue();
  }

  private detachPlayer(): void {
    this.playerObserver?.disconnect();
    this.playerObserver = null;
    this.attachedVideo?.removeEventListener("seeking", this.handleSeek);
    this.attachedVideo = null;
    this.attachedPlayer = null;
  }

  private captureCue(): void {
    if (
      !this.enabled ||
      this.transcript.length > 0 ||
      classifyTrack(this.currentInfo) !== "spanish_active"
    ) {
      return;
    }
    const segments = Array.from(
      document.querySelectorAll<HTMLElement>(YOUTUBE_SELECTORS.captionSegment),
    );
    const text = segments.map((segment) => segment.innerText).join(" ");
    const videoId = this.currentInfo.videoId ?? getVideoId();
    if (!videoId || !text.trim()) return;
    const startTime =
      this.attachedVideo?.currentTime ?? this.currentInfo.currentTime ?? 0;
    this.stabilizer.push(text, {
      videoId,
      startTime,
      observedAt: Date.now(),
      id: (stableText) =>
        `${videoId}:${Math.floor(startTime * 4)}:${stableHash(stableText)}`,
    });
  }

  private async ensureTranscript(info: YouTubeTrackInfo): Promise<void> {
    if (!this.enabled || !info.videoId) return;
    const candidates = spanishTrackCandidates(info.captionTracks);
    const firstTrack = candidates[0];
    if (!firstTrack) return;
    const key = `${info.videoId}:${candidates
      .map(
        (track) =>
          `${track.languageCode}:${track.kind}:${track.baseUrl ?? "dom"}`,
      )
      .join("|")}`;
    if (key === this.transcriptKey) return;

    this.clearTranscript();
    this.transcriptKey = key;
    const abort = new AbortController();
    this.transcriptAbort = abort;
    this.callbacks.onTranscriptStatus("loading", firstTrack.kind === "asr");

    for (let attempt = 0; attempt < 3; attempt += 1) {
      for (const track of candidates) {
        if (!track.baseUrl) continue;
        try {
          const transcript = await loadYouTubeTranscript(track, abort.signal);
          if (abort.signal.aborted || this.transcriptKey !== key) return;
          this.acceptTranscript(transcript, track.kind === "asr");
          return;
        } catch {
          if (abort.signal.aborted || this.transcriptKey !== key) return;
        }
      }

      for (const track of candidates) {
        try {
          const transcript = await loadDirectYouTubeTranscript(
            info.videoId,
            track,
            abort.signal,
          );
          if (abort.signal.aborted || this.transcriptKey !== key) return;
          this.acceptTranscript(transcript, track.kind === "asr");
          return;
        } catch {
          if (abort.signal.aborted || this.transcriptKey !== key) return;
        }
      }

      if (attempt < 2) await this.waitForRetry(abort.signal);
    }

    const fallbackTrack =
      candidates.find((track) => track.kind === "asr") ?? firstTrack;
    this.requestNativeTrackFallback(fallbackTrack);
  }

  private acceptTranscript(
    transcript: TranscriptCue[],
    automatic: boolean,
  ): void {
    this.transcript = transcript;
    this.callbacks.onTranscriptStatus("ready", automatic);
    this.emitTranscriptCue();
  }

  private waitForRetry(signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const timer = window.setTimeout(resolve, 900);
      signal.addEventListener(
        "abort",
        () => {
          window.clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
  }

  private requestNativeTrackFallback(
    track: YouTubeTrackInfo["captionTracks"][number],
  ): void {
    window.postMessage(
      {
        source: YOUTUBE_BRIDGE_SOURCE,
        type: YOUTUBE_CONTROL_EVENT,
        payload: { languageCode: track.languageCode, kind: track.kind },
      },
      location.origin,
    );
    this.callbacks.onTranscriptStatus("loading", track.kind === "asr");
    this.fallbackErrorTimer = window.setTimeout(() => {
      this.fallbackErrorTimer = null;
      if (classifyTrack(this.currentInfo) !== "spanish_active") {
        this.callbacks.onTranscriptStatus("error", track.kind === "asr");
      }
    }, 10_000);
  }

  private restoreNativeCaptionState(): void {
    window.postMessage(
      {
        source: YOUTUBE_BRIDGE_SOURCE,
        type: YOUTUBE_RESTORE_EVENT,
      },
      location.origin,
    );
  }

  private emitTranscriptCue(): void {
    if (!this.enabled || this.transcript.length === 0) return;
    const videoId = this.currentInfo.videoId ?? getVideoId();
    if (!videoId) return;
    const currentTime =
      this.attachedVideo?.currentTime ?? this.currentInfo.currentTime;
    const cue = findTranscriptCue(this.transcript, currentTime);
    if (!cue) return;
    const cueKey = `${videoId}:${cue.startTime}:${stableHash(cue.text)}`;
    if (cueKey === this.lastTranscriptCue) return;
    this.lastTranscriptCue = cueKey;
    this.callbacks.onCue({
      id: cueKey,
      videoId,
      text: cue.text,
      startTime: cue.startTime,
      observedAt: Date.now(),
    });
  }

  private clearTranscript(): void {
    this.transcriptAbort?.abort();
    this.transcriptAbort = null;
    this.transcript = [];
    this.transcriptKey = "";
    this.lastTranscriptCue = "";
    if (this.fallbackErrorTimer !== null) {
      window.clearTimeout(this.fallbackErrorTimer);
      this.fallbackErrorTimer = null;
    }
  }

  private handleSeek = (): void => {
    this.stabilizer.reset();
    this.lastTranscriptCue = "";
    this.callbacks.onSeek();
    this.emitTranscriptCue();
  };

  private handleNavigation = (): void => {
    const videoId = getVideoId();
    this.restoreNativeCaptionState();
    this.stabilizer.reset();
    this.clearTranscript();
    this.currentInfo = { ...this.currentInfo, videoId, captionTracks: [] };
    this.callbacks.onNavigation(videoId);
    this.attachPlayer();
  };

  private handleBridgeMessage = (event: MessageEvent): void => {
    if (
      event.source !== window ||
      event.origin !== location.origin ||
      !event.data ||
      event.data.source !== YOUTUBE_BRIDGE_SOURCE ||
      event.data.type !== YOUTUBE_BRIDGE_EVENT
    ) {
      return;
    }
    const info = event.data.payload as YouTubeTrackInfo;
    if (!info || !Array.isArray(info.captionTracks)) return;
    const previousVideoId = this.currentInfo.videoId;
    this.currentInfo = info;
    if (info.videoId !== previousVideoId) {
      this.stabilizer.reset();
      this.clearTranscript();
      this.callbacks.onNavigation(info.videoId);
    }
    this.callbacks.onTrackState(classifyTrack(info), info);
    if (
      this.enabled &&
      classifyTrack(info) === "spanish_active" &&
      this.transcript.length === 0
    ) {
      if (this.fallbackErrorTimer !== null) {
        window.clearTimeout(this.fallbackErrorTimer);
        this.fallbackErrorTimer = null;
      }
      const activeTrack = info.captionTracks.find(
        (track) => track.languageCode === info.activeLanguage,
      );
      this.callbacks.onTranscriptStatus("ready", activeTrack?.kind === "asr");
    }
    if (this.enabled) void this.ensureTranscript(info);
    if (info.captionsVisible) this.captureCue();
  };
}
