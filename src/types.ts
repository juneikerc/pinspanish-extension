export type SubtitleSize = "small" | "medium" | "large";

export interface UserSettings {
  enabled: boolean;
  showEnglish: boolean;
  subtitleSize: SubtitleSize;
}

export const DEFAULT_SETTINGS: UserSettings = {
  enabled: false,
  showEnglish: true,
  subtitleSize: "medium",
};

export type ModelAvailability =
  "available" | "downloadable" | "downloading" | "unavailable";

export type OverlayStatus =
  | "off"
  | "checking"
  | "needs_activation"
  | "downloading"
  | "ready"
  | "translating"
  | "transcript_loading"
  | "no_spanish_transcript"
  | "transcript_error"
  | "unsupported"
  | "unavailable"
  | "error";

export interface OverlayState {
  status: OverlayStatus;
  enabled: boolean;
  downloadProgress?: number;
  detail?: string;
}

export interface CaptionCue {
  id: string;
  videoId: string;
  text: string;
  startTime: number;
  observedAt: number;
}

export type CaptionTrackState =
  "spanish_active" | "spanish_transcript" | "no_spanish_transcript" | "unknown";

export interface YouTubeCaptionTrack {
  languageCode: string;
  kind: "asr" | "standard";
  name: string;
  baseUrl?: string;
}

export interface YouTubeTrackInfo {
  videoId: string | null;
  title: string;
  activeLanguage: string | null;
  captionTracks: YouTubeCaptionTrack[];
  captionsVisible: boolean;
  currentTime: number;
}

export interface VocabularyDraft {
  spanish: string;
  englishExpression?: string;
  englishSubtitle: string;
  spanishSubtitle: string;
  videoId: string;
  videoTitle: string;
  videoUrl: string;
  timestamp: number;
}

export interface VocabularyEntry extends VocabularyDraft {
  id: string;
  normalizedSpanish: string;
  dedupeKey: string;
  createdAt: string;
  updatedAt?: string;
}

export type SaveVocabularyResult =
  | { status: "saved"; entry: VocabularyEntry }
  | { status: "duplicate"; entry: VocabularyEntry };

export type BackgroundRequest =
  | { type: "vocabulary:save"; draft: VocabularyDraft }
  | { type: "vocabulary:list" }
  | { type: "vocabulary:count" }
  | { type: "vocabulary:delete"; id: string }
  | { type: "vocabulary:clear" };

export type BackgroundResponse =
  | { ok: true; data: SaveVocabularyResult }
  | { ok: true; data: VocabularyEntry[] }
  | { ok: true; data: number }
  | { ok: true; data: undefined }
  | { ok: false; error: string };

export type ContentRequest =
  | { type: "overlay:get-state" }
  | { type: "overlay:settings-updated"; settings: UserSettings };

export interface ContentResponse {
  ok: boolean;
  state?: OverlayState;
}
