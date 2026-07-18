import { useEffect, useMemo, useState } from "react";

import { isWordToken, normalizeWhitespace, tokenizeSpanish } from "../lib/text";
import type {
  OverlayState,
  SaveVocabularyResult,
  UserSettings,
  VocabularyDraft,
} from "../types";

interface SubtitlePair {
  english: string;
  spanish: string;
  videoId: string;
  videoTitle: string;
  timestamp: number;
}

export interface OverlayAppProps {
  state: OverlayState;
  settings: UserSettings;
  subtitle: SubtitlePair | null;
  onActivate(): Promise<void>;
  onTranslateSelection(spanish: string): Promise<string>;
  onSave(draft: VocabularyDraft): Promise<SaveVocabularyResult>;
}

const STATUS_COPY: Partial<Record<OverlayState["status"], string>> = {
  checking: "Checking English translation…",
  needs_activation: "Start English translation to prepare it for this video.",
  downloading: "Downloading the Spanish–English language package…",
  ready: "Waiting for the next Spanish line…",
  transcript_loading: "Preparing this video’s Spanish transcript…",
  no_spanish_transcript:
    "YouTube does not have a Spanish transcript for this video.",
  transcript_error: "The Spanish transcript is not available right now.",
  unsupported: "Translation is not supported in this version of Chrome.",
  unavailable: "The translation is not available on this device right now.",
  error: "The translation is not available right now. Try again in a moment.",
};

export function OverlayApp({
  state,
  settings,
  subtitle,
  onActivate,
  onTranslateSelection,
  onSave,
}: OverlayAppProps) {
  if (!state.enabled || state.status === "off") return null;

  const shouldShowStatus =
    state.status !== "translating" &&
    (state.status !== "ready" || subtitle === null);

  return (
    <section
      aria-label="PinSpanish subtitle translation"
      className={`overlay overlay--${settings.subtitleSize}`}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {shouldShowStatus && (
        <div aria-live="polite" className="status-card" role="status">
          <span className="status-card__pin" aria-hidden="true">
            Ñ
          </span>
          <div>
            <strong>PinSpanish</strong>
            <p>{state.detail ?? STATUS_COPY[state.status]}</p>
            {state.status === "downloading" && (
              <Progress value={state.downloadProgress ?? 0} />
            )}
          </div>
          {(state.status === "needs_activation" ||
            state.status === "error") && (
            <button className="start-button" type="button" onClick={onActivate}>
              {state.status === "error" ? "Try again" : "Start translation"}
            </button>
          )}
        </div>
      )}

      {subtitle && (
        <SubtitleCard
          key={`${subtitle.videoId}:${subtitle.timestamp}:${subtitle.spanish}`}
          settings={settings}
          subtitle={subtitle}
          onTranslateSelection={onTranslateSelection}
          onSave={onSave}
        />
      )}
    </section>
  );
}

function Progress({ value }: { value: number }) {
  const percent = Math.round(value * 100);
  return (
    <div className="progress-wrap">
      <div
        aria-label={`Language package download: ${percent}%`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={percent}
        className="progress"
        role="progressbar"
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <span>{percent}%</span>
    </div>
  );
}

function SubtitleCard({
  settings,
  subtitle,
  onTranslateSelection,
  onSave,
}: {
  settings: UserSettings;
  subtitle: SubtitlePair;
  onTranslateSelection(spanish: string): Promise<string>;
  onSave(draft: VocabularyDraft): Promise<SaveVocabularyResult>;
}) {
  const tokens = useMemo(
    () => tokenizeSpanish(subtitle.spanish),
    [subtitle.spanish],
  );
  const [range, setRange] = useState<[number, number] | null>(null);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "duplicate" | "error"
  >("idle");
  const [meaning, setMeaning] = useState("");
  const [meaningState, setMeaningState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");

  const selectedText = range
    ? normalizeWhitespace(tokens.slice(range[0], range[1] + 1).join(""))
    : "";

  useEffect(() => {
    if (!selectedText) return;
    let cancelled = false;
    void onTranslateSelection(selectedText)
      .then((translated) => {
        if (cancelled) return;
        setMeaning(translated);
        setMeaningState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setMeaningState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [onTranslateSelection, selectedText]);

  const selectToken = (index: number, extend: boolean) => {
    if (!isWordToken(tokens[index] ?? "")) return;
    if (extend && anchor !== null) {
      setRange([Math.min(anchor, index), Math.max(anchor, index)]);
    } else {
      setAnchor(index);
      setRange([index, index]);
    }
    setMeaning("");
    setMeaningState("loading");
    setSaveState("idle");
  };

  const save = async () => {
    if (!selectedText) return;
    setSaveState("saving");
    try {
      const result = await onSave({
        spanish: selectedText,
        englishExpression: meaning || undefined,
        englishSubtitle: subtitle.english,
        spanishSubtitle: subtitle.spanish,
        videoId: subtitle.videoId,
        videoTitle: subtitle.videoTitle,
        videoUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(subtitle.videoId)}`,
        timestamp: subtitle.timestamp,
      });
      setSaveState(result.status);
    } catch {
      setSaveState("error");
    }
  };

  return (
    <div className="subtitle-card">
      <div className="subtitle-line subtitle-line--spanish">
        <span className="language-label">Spanish · original</span>
        <p aria-label={`Spanish caption: ${subtitle.spanish}`} lang="es">
          {tokens.map((token, index) => {
            if (!isWordToken(token)) {
              return <span key={`${index}-${token}`}>{token}</span>;
            }
            const selected = Boolean(
              range && index >= range[0] && index <= range[1],
            );
            return (
              <button
                aria-label={`Select ${token}`}
                aria-pressed={selected}
                className={selected ? "word word--selected" : "word"}
                key={`${index}-${token}`}
                lang="es"
                type="button"
                onClick={(event) => selectToken(index, event.shiftKey)}
              >
                {token}
              </button>
            );
          })}
        </p>
      </div>
      {settings.showEnglish && subtitle.english && (
        <div className="subtitle-line subtitle-line--english">
          <span className="language-label">English · support</span>
          <p aria-label={`English translation: ${subtitle.english}`} lang="en">
            {subtitle.english}
          </p>
        </div>
      )}

      {range && (
        <div className="save-tray">
          <div className="selection-result">
            <span className="save-tray__label">Selected Spanish</span>
            <strong lang="es">{selectedText}</strong>
            <span aria-live="polite" className="selection-meaning" lang="en">
              {meaningState === "loading" && "Translating…"}
              {meaningState === "ready" && meaning}
              {meaningState === "error" &&
                "Start translation to see its English meaning."}
            </span>
          </div>
          <button
            className="save-button"
            disabled={saveState === "saving" || saveState === "saved"}
            type="button"
            onClick={save}
          >
            {saveState === "saving"
              ? "Saving…"
              : saveState === "saved"
                ? "Saved"
                : "Save phrase"}
          </button>
          <button
            aria-label="Close save prompt"
            className="close-button"
            type="button"
            onClick={() => {
              setRange(null);
              setMeaning("");
              setMeaningState("idle");
            }}
          >
            ×
          </button>
          <p aria-live="polite" className="save-feedback">
            {saveState === "duplicate" &&
              "This phrase is already in your list."}
            {saveState === "saved" && "Saved in this browser."}
            {saveState === "error" &&
              "This phrase could not be saved right now."}
          </p>
        </div>
      )}
    </div>
  );
}
