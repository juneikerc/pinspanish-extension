import { useEffect, useState } from "react";

import { BrandMark, Wordmark } from "../components/BrandMark";
import {
  sendBackgroundMessage,
  sendContentMessage,
} from "../messaging/runtime";
import { getSettings, setSettings } from "../settings/settings-store";
import type { OverlayState, SubtitleSize, UserSettings } from "../types";
import { DEFAULT_SETTINGS } from "../types";

type PopupConnection = "loading" | "not_youtube" | "connected" | "missing";

const STATUS_TEXT: Record<OverlayState["status"], string> = {
  off: "PinSpanish is off.",
  checking: "Checking English support…",
  needs_activation:
    "Click Start translation on the video to enable English support.",
  downloading: "Preparing English support…",
  ready: "PinSpanish is ready. Click a word or Translate line.",
  translating: "Translating your selection…",
  transcript_loading: "Preparing this video’s Spanish subtitles…",
  no_spanish_transcript:
    "YouTube does not provide Spanish subtitles for this video.",
  transcript_error: "The Spanish subtitles are not available right now.",
  unsupported: "Translation is not supported in this version of Chrome.",
  unavailable: "The translation is not available on this device right now.",
  error: "The translation is not available right now. Try again in a moment.",
};

export function PopupApp() {
  const [settings, setLocalSettings] = useState<UserSettings | null>(null);
  const [overlayState, setOverlayState] = useState<OverlayState | null>(null);
  const [connection, setConnection] = useState<PopupConnection>("loading");
  const [tabId, setTabId] = useState<number | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function loadInitialState() {
      try {
        const [loadedSettings, countResponse, tabs] = await Promise.all([
          getSettings(),
          sendBackgroundMessage({ type: "vocabulary:count" }),
          chrome.tabs.query({ active: true, currentWindow: true }),
        ]);
        setLocalSettings(loadedSettings);
        if (countResponse.ok && typeof countResponse.data === "number") {
          setSavedCount(countResponse.data);
        }
        const activeTab = tabs[0];
        if (!activeTab?.id) {
          setConnection("missing");
          return;
        }
        setTabId(activeTab.id);
        try {
          const response = await sendContentMessage(activeTab.id, {
            type: "overlay:get-state",
          });
          if (response.ok && response.state) {
            setOverlayState(response.state);
            setConnection("connected");
          } else {
            setConnection("missing");
          }
        } catch {
          setConnection(
            activeTab.url &&
              !activeTab.url.startsWith("https://www.youtube.com/")
              ? "not_youtube"
              : "missing",
          );
        }
      } catch {
        setLocalSettings(DEFAULT_SETTINGS);
        setConnection("missing");
      }
    }

    void loadInitialState();
  }, []);

  const updateSettings = async (next: UserSettings) => {
    setBusy(true);
    setLocalSettings(next);
    try {
      await setSettings(next);
      if (tabId !== null && connection === "connected") {
        const response = await sendContentMessage(tabId, {
          type: "overlay:settings-updated",
          settings: next,
        });
        if (response.state) setOverlayState(response.state);
      }
    } catch {
      setOverlayState({ enabled: next.enabled, status: "error" });
      setConnection("missing");
    } finally {
      setBusy(false);
    }
  };

  if (!settings) {
    return (
      <main className="popup popup--loading">
        <span className="loading-mark" aria-hidden="true" />
        <p>Opening PinSpanish…</p>
      </main>
    );
  }

  const statusText =
    connection === "not_youtube"
      ? settings.enabled
        ? "PinSpanish is on. Open a YouTube video with Spanish subtitles."
        : "Open a YouTube video with Spanish subtitles to begin."
      : connection === "missing"
        ? settings.enabled
          ? "PinSpanish is on. Open or reload a YouTube video with Spanish subtitles."
          : "Open or reload a YouTube video with Spanish subtitles so PinSpanish can connect."
        : overlayState
          ? (overlayState.detail ?? STATUS_TEXT[overlayState.status])
          : settings.enabled
            ? "Preparing English support…"
            : "PinSpanish is off.";

  return (
    <main className="popup">
      <header className="popup-header">
        <BrandMark size={38} />
        <div>
          <Wordmark />
          <p>Spanish subtitles · English support</p>
        </div>
      </header>

      <section className="watch-control" aria-labelledby="translation-heading">
        <div className="watch-control__copy">
          <p className="eyebrow">While you watch</p>
          <h1 id="translation-heading">English support</h1>
        </div>
        <button
          aria-checked={settings.enabled}
          aria-label="English support"
          className={settings.enabled ? "switch switch--on" : "switch"}
          disabled={busy}
          role="switch"
          type="button"
          onClick={() =>
            void updateSettings({ ...settings, enabled: !settings.enabled })
          }
        >
          <span className="switch__thumb" />
        </button>
      </section>

      <div
        aria-live="polite"
        className={`status status--${overlayState?.status ?? connection}`}
        role="status"
      >
        <span className="status__dot" aria-hidden="true" />
        <div>
          <p>{statusText}</p>
          {overlayState?.status === "downloading" && (
            <span>
              {Math.round((overlayState.downloadProgress ?? 0) * 100)}%
              downloaded
            </span>
          )}
        </div>
      </div>

      <section className="preferences" aria-labelledby="display-heading">
        <div className="section-heading">
          <h2 id="display-heading">Subtitle display</h2>
          <span>Saved for this browser</span>
        </div>
        <label className="check-row">
          <span>
            <strong>Show line translations</strong>
            <small>Word meanings remain available.</small>
          </span>
          <input
            checked={settings.showEnglish}
            type="checkbox"
            onChange={(event) =>
              void updateSettings({
                ...settings,
                showEnglish: event.target.checked,
              })
            }
          />
        </label>
        <fieldset className="size-control">
          <legend>Spanish text size</legend>
          <div>
            {(["small", "medium", "large"] as SubtitleSize[]).map((size) => (
              <button
                aria-pressed={settings.subtitleSize === size}
                className={settings.subtitleSize === size ? "size--active" : ""}
                key={size}
                type="button"
                onClick={() =>
                  void updateSettings({ ...settings, subtitleSize: size })
                }
              >
                {size[0]?.toUpperCase()}
                {size.slice(1)}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <a
        className="saved-link"
        href={chrome.runtime.getURL("vocabulary.html")}
        rel="noreferrer"
        target="_blank"
      >
        <span>
          <strong>Saved Spanish</strong>
          <small>
            {savedCount === 1 ? "1 saved item" : `${savedCount} saved items`} in
            this browser
          </small>
        </span>
        <span aria-hidden="true">Open →</span>
      </a>

      <footer>
        <span>Spanish text is translated by Chrome on this device.</span>
        <a href="https://pinspanish.org" rel="noreferrer" target="_blank">
          PinSpanish.org
        </a>
      </footer>
    </main>
  );
}
