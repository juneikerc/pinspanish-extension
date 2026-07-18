import { normalizeCaption } from "../lib/text";
import type { YouTubeCaptionTrack } from "../types";

export interface TranscriptCue {
  text: string;
  startTime: number;
  endTime: number;
}

interface Json3Transcript {
  events?: Array<{
    tStartMs?: number;
    dDurationMs?: number;
    segs?: Array<{ utf8?: string }>;
  }>;
}

export function isSpanishLanguage(language: string | null): boolean {
  return Boolean(language && /^es(?:-|$)/iu.test(language));
}

export function selectSpanishTrack(
  tracks: YouTubeCaptionTrack[],
): YouTubeCaptionTrack | null {
  return spanishTrackCandidates(tracks)[0] ?? null;
}

export function spanishTrackCandidates(
  tracks: YouTubeCaptionTrack[],
): YouTubeCaptionTrack[] {
  const spanish = tracks.filter((track) =>
    isSpanishLanguage(track.languageCode),
  );
  return [
    ...spanish.filter((track) => track.kind === "standard" && track.baseUrl),
    ...spanish.filter((track) => track.kind === "asr" && track.baseUrl),
    ...spanish.filter((track) => track.kind === "standard" && !track.baseUrl),
    ...spanish.filter((track) => track.kind === "asr" && !track.baseUrl),
  ];
}

export function buildTranscriptUrl(
  baseUrl: string,
  format: "json3" | "srv3" | "xml" = "json3",
): string {
  const url = new URL(baseUrl.replace(/\\u0026/gu, "&"), location.origin);
  if (url.origin !== location.origin || url.pathname !== "/api/timedtext") {
    throw new Error("YouTube returned an invalid transcript URL.");
  }
  if (format !== "xml") url.searchParams.set("fmt", format);
  else url.searchParams.delete("fmt");
  return url.toString();
}

export function parseXmlTranscript(payload: string): TranscriptCue[] {
  const document = new DOMParser().parseFromString(payload, "text/xml");
  if (document.querySelector("parsererror")) return [];
  return Array.from(document.querySelectorAll("text")).flatMap((element) => {
    const startTime = Number(element.getAttribute("start"));
    if (!Number.isFinite(startTime)) return [];
    const text = normalizeCaption(element.textContent ?? "");
    if (!text) return [];
    const rawDuration = Number(element.getAttribute("dur"));
    const duration =
      Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 2;
    return [{ text, startTime, endTime: startTime + duration }];
  });
}

export function parseJson3Transcript(
  payload: Json3Transcript,
): TranscriptCue[] {
  return (payload.events ?? []).flatMap((event) => {
    if (!Number.isFinite(event.tStartMs)) return [];
    const text = normalizeCaption(
      (event.segs ?? []).map((segment) => segment.utf8 ?? "").join(""),
    );
    if (!text) return [];
    const startTime = (event.tStartMs ?? 0) / 1000;
    const duration = Math.max(250, event.dDurationMs ?? 2000) / 1000;
    return [{ text, startTime, endTime: startTime + duration }];
  });
}

export async function loadYouTubeTranscript(
  track: YouTubeCaptionTrack,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<TranscriptCue[]> {
  if (!track.baseUrl) throw new Error("The Spanish transcript has no URL.");
  const attempts: Array<{
    format: "json3" | "srv3" | "xml";
    error?: string;
  }> = [{ format: "json3" }, { format: "srv3" }, { format: "xml" }];
  for (const attempt of attempts) {
    const response = await fetcher(
      buildTranscriptUrl(track.baseUrl, attempt.format),
      {
        credentials: "include",
        signal,
      },
    );
    if (!response.ok) {
      attempt.error = `HTTP ${response.status}`;
      continue;
    }
    const body = await response.text();
    const cues =
      attempt.format === "json3"
        ? parseJson3Body(body)
        : parseXmlTranscript(body);
    if (cues.length > 0) return cues;
    attempt.error = "empty response";
  }
  throw new Error(
    `The Spanish transcript failed (${attempts
      .map((attempt) => `${attempt.format}: ${attempt.error ?? "unknown"}`)
      .join(", ")}).`,
  );
}

export async function loadDirectYouTubeTranscript(
  videoId: string,
  track: YouTubeCaptionTrack,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<TranscriptCue[]> {
  const attempts: Array<"json3" | "srv3" | "xml"> = ["json3", "srv3", "xml"];
  for (const format of attempts) {
    const url = new URL("/api/timedtext", location.origin);
    url.searchParams.set("v", videoId);
    url.searchParams.set("lang", track.languageCode);
    if (track.kind === "asr") url.searchParams.set("kind", "asr");
    if (format !== "xml") url.searchParams.set("fmt", format);
    const response = await fetcher(url.toString(), {
      credentials: "include",
      signal,
    });
    if (!response.ok) continue;
    const body = await response.text();
    const cues =
      format === "json3" ? parseJson3Body(body) : parseXmlTranscript(body);
    if (cues.length > 0) return cues;
  }
  throw new Error("YouTube's direct Spanish transcript endpoint was empty.");
}

function parseJson3Body(body: string): TranscriptCue[] {
  try {
    return parseJson3Transcript(JSON.parse(body) as Json3Transcript);
  } catch {
    return [];
  }
}

export function findTranscriptCue(
  cues: TranscriptCue[],
  currentTime: number,
): TranscriptCue | null {
  let low = 0;
  let high = cues.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const cue = cues[middle];
    if (!cue) return null;
    if (currentTime < cue.startTime) high = middle - 1;
    else if (currentTime >= cue.endTime) low = middle + 1;
    else return cue;
  }
  return null;
}
