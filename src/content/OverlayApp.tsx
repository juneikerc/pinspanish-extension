import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  isWordToken,
  normalizeForComparison,
  normalizeWhitespace,
  tokenizeSpanish,
} from "../lib/text";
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

export type SavedWords = Readonly<Record<string, string>>;

export interface OverlayAppProps {
  state: OverlayState;
  settings: UserSettings;
  savedWords: SavedWords;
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
  savedWords,
  subtitle,
  onActivate,
  onTranslateSelection,
  onSave,
}: OverlayAppProps) {
  const overlayRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  if (!state.enabled || state.status === "off") return null;

  const shouldShowStatus =
    state.status !== "translating" &&
    (state.status !== "ready" || subtitle === null);

  const startDragging = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const drag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const activeDrag = dragRef.current;
    const overlay = overlayRef.current;
    if (!activeDrag || activeDrag.pointerId !== event.pointerId || !overlay) {
      return;
    }
    const host = overlay.getRootNode();
    const player = host instanceof ShadowRoot ? host.host.parentElement : null;
    const playerRect = player?.getBoundingClientRect();
    const overlayRect = overlay.getBoundingClientRect();
    const nextX = activeDrag.originX + event.clientX - activeDrag.startX;
    const nextY = activeDrag.originY + event.clientY - activeDrag.startY;
    const padding = 8;

    if (!playerRect) {
      setOffset({ x: nextX, y: nextY });
      return;
    }

    const movementX = nextX - offset.x;
    const movementY = nextY - offset.y;
    const minX = offset.x + playerRect.left + padding - overlayRect.left;
    const maxX = offset.x + playerRect.right - padding - overlayRect.right;
    const minY = offset.y + playerRect.top + padding - overlayRect.top;
    const maxY = offset.y + playerRect.bottom - padding - overlayRect.bottom;

    setOffset({
      x: Math.min(maxX, Math.max(minX, offset.x + movementX)),
      y: Math.min(maxY, Math.max(minY, offset.y + movementY)),
    });
  };

  const stopDragging = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };

  return (
    <section
      aria-label="PinSpanish subtitle translation"
      className={`overlay overlay--${settings.subtitleSize}`}
      ref={overlayRef}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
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
          savedWords={savedWords}
          settings={settings}
          subtitle={subtitle}
          onTranslateSelection={onTranslateSelection}
          onSave={onSave}
          onDrag={drag}
          onDragEnd={stopDragging}
          onDragStart={startDragging}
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
  savedWords,
  subtitle,
  onTranslateSelection,
  onSave,
  onDrag,
  onDragEnd,
  onDragStart,
}: {
  settings: UserSettings;
  savedWords: SavedWords;
  subtitle: SubtitlePair;
  onTranslateSelection(spanish: string): Promise<string>;
  onSave(draft: VocabularyDraft): Promise<SaveVocabularyResult>;
  onDrag(event: ReactPointerEvent<HTMLButtonElement>): void;
  onDragEnd(event: ReactPointerEvent<HTMLButtonElement>): void;
  onDragStart(event: ReactPointerEvent<HTMLButtonElement>): void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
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
  const [lineTranslation, setLineTranslation] = useState(subtitle.english);
  const [lineState, setLineState] = useState<
    "idle" | "loading" | "ready" | "error"
  >(subtitle.english ? "ready" : "idle");
  const [popoverPosition, setPopoverPosition] = useState({ left: 0, top: 0 });

  const selectedText = range
    ? normalizeWhitespace(tokens.slice(range[0], range[1] + 1).join(""))
    : "";
  const isSingleWord = Boolean(
    range &&
    tokens.slice(range[0], range[1] + 1).filter(isWordToken).length === 1,
  );
  const selectedKey = normalizeForComparison(selectedText);
  const isSavedWord = Boolean(
    isSingleWord &&
    Object.prototype.hasOwnProperty.call(savedWords, selectedKey),
  );

  useEffect(() => {
    if (!selectedText) return;
    if (isSavedWord) return;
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
  }, [isSavedWord, onTranslateSelection, selectedText]);

  const selectToken = (
    index: number,
    extend: boolean,
    target: HTMLButtonElement,
  ) => {
    if (!isWordToken(tokens[index] ?? "")) return;
    const cardRect = cardRef.current?.getBoundingClientRect();
    const wordRect = target.getBoundingClientRect();
    if (cardRect) {
      const preferredLeft = wordRect.left - cardRect.left + wordRect.width / 2;
      const horizontalInset = Math.min(150, cardRect.width / 2);
      setPopoverPosition({
        left: Math.min(
          cardRect.width - horizontalInset,
          Math.max(horizontalInset, preferredLeft),
        ),
        top: wordRect.top - cardRect.top,
      });
    }
    if (extend && anchor !== null) {
      setRange([Math.min(anchor, index), Math.max(anchor, index)]);
    } else {
      setAnchor(index);
      setRange([index, index]);
    }
    const tokenKey = normalizeForComparison(tokens[index] ?? "");
    const tokenIsSaved = Object.prototype.hasOwnProperty.call(
      savedWords,
      tokenKey,
    );
    if (!extend && tokenIsSaved) {
      setMeaning(savedWords[tokenKey] || "No saved English meaning.");
      setMeaningState("ready");
    } else {
      setMeaning("");
      setMeaningState("loading");
    }
    setSaveState("idle");
  };

  const save = async () => {
    if (!selectedText) return;
    setSaveState("saving");
    try {
      const result = await onSave({
        spanish: selectedText,
        englishExpression: meaning || undefined,
        englishSubtitle: lineTranslation,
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

  const translateLine = async () => {
    setLineState("loading");
    try {
      const translated = await onTranslateSelection(subtitle.spanish);
      setLineTranslation(translated);
      setLineState("ready");
    } catch {
      setLineState("error");
    }
  };

  return (
    <div className="subtitle-card" ref={cardRef}>
      <div className="subtitle-toolbar">
        <button
          aria-label="Move subtitles"
          className="drag-handle"
          type="button"
          onPointerCancel={onDragEnd}
          onPointerDown={onDragStart}
          onPointerMove={onDrag}
          onPointerUp={onDragEnd}
        >
          <span aria-hidden="true" className="drag-handle__grip" />
          Move
        </button>
        {settings.showEnglish && (
          <button
            className="translate-line-button"
            disabled={lineState === "loading"}
            type="button"
            onClick={translateLine}
          >
            {lineState === "loading"
              ? "Translating…"
              : lineState === "ready"
                ? "Translate again"
                : "Translate line"}
          </button>
        )}
      </div>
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
            const saved = Object.prototype.hasOwnProperty.call(
              savedWords,
              normalizeForComparison(token),
            );
            return (
              <button
                aria-label={saved ? `${token}, saved word` : `Select ${token}`}
                aria-pressed={selected}
                className={[
                  "word",
                  saved ? "word--saved" : "",
                  selected ? "word--selected" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={`${index}-${token}`}
                lang="es"
                type="button"
                onClick={(event) =>
                  selectToken(index, event.shiftKey, event.currentTarget)
                }
              >
                {token}
              </button>
            );
          })}
        </p>
      </div>
      {settings.showEnglish && lineState === "ready" && lineTranslation && (
        <div className="subtitle-line subtitle-line--english">
          <span className="language-label">English · support</span>
          <p aria-label={`English translation: ${lineTranslation}`} lang="en">
            {lineTranslation}
          </p>
        </div>
      )}
      {settings.showEnglish && lineState === "error" && (
        <p aria-live="polite" className="line-feedback">
          The line could not be translated right now.
        </p>
      )}

      {range && (
        <div
          aria-label={`Translation for ${selectedText}`}
          className="selection-popover"
          role="dialog"
          style={{
            left: `${popoverPosition.left}px`,
            top: `${popoverPosition.top}px`,
          }}
        >
          <div className="selection-result">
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
            disabled={
              isSavedWord || saveState === "saving" || saveState === "saved"
            }
            type="button"
            onClick={save}
          >
            {isSavedWord
              ? "Saved"
              : saveState === "saving"
                ? "Saving…"
                : saveState === "saved"
                  ? "Saved"
                  : isSingleWord
                    ? "Save word"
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
              `This ${isSingleWord ? "word" : "phrase"} is already in your list.`}
            {saveState === "saved" && "Saved in this browser."}
            {saveState === "error" &&
              `This ${isSingleWord ? "word" : "phrase"} could not be saved right now.`}
          </p>
        </div>
      )}
    </div>
  );
}
