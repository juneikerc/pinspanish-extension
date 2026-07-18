import {
  YOUTUBE_BRIDGE_EVENT,
  YOUTUBE_BRIDGE_SOURCE,
  YOUTUBE_CONTROL_EVENT,
  YOUTUBE_RESTORE_EVENT,
  YOUTUBE_SELECTORS,
} from "../youtube/selectors";
import type { YouTubeCaptionTrack, YouTubeTrackInfo } from "../types";
import {
  choosePlayerCaptionTrack,
  type PlayerCaptionTrack,
} from "../youtube/player-track-control";
import {
  enableCaptionRendering,
  restoreCaptionRendering,
} from "../youtube/player-caption-rendering";

interface YouTubePlayer extends HTMLElement {
  getCurrentTime?: () => number;
  getVideoData?: () => { video_id?: string; title?: string };
  getOption?: (namespace: string, option: string) => unknown;
  getPlayerResponse?: () => RawPlayerResponse;
  loadModule?: (name: string) => void;
  setOption?: (namespace: string, option: string, value: unknown) => void;
}

interface RawTrack extends PlayerCaptionTrack {
  baseUrl?: string;
  kind?: string;
  languageCode?: string;
  name?: string | { simpleText?: string; runs?: Array<{ text?: string }> };
  id?: string;
  vssId?: string;
}

interface RawPlayerResponse {
  videoDetails?: { videoId?: string };
  captions?: {
    playerCaptionsTracklistRenderer?: { captionTracks?: RawTrack[] };
  };
}

interface YouTubeWindow extends Window {
  ytInitialPlayerResponse?: RawPlayerResponse;
  ytplayer?: { config?: { args?: { player_response?: string } } };
}

let captionsEnabledByPinSpanish = false;

function globalPlayerResponse(
  expectedVideoId: string | null,
): RawPlayerResponse | null {
  const youtubeWindow = window as YouTubeWindow;
  const candidates: RawPlayerResponse[] = [];
  if (youtubeWindow.ytInitialPlayerResponse) {
    candidates.push(youtubeWindow.ytInitialPlayerResponse);
  }
  const serialized = youtubeWindow.ytplayer?.config?.args?.player_response;
  if (serialized) {
    try {
      candidates.push(JSON.parse(serialized) as RawPlayerResponse);
    } catch {
      // YouTube may replace this value during SPA navigation.
    }
  }
  return (
    candidates.find(
      (response) =>
        !expectedVideoId || response.videoDetails?.videoId === expectedVideoId,
    ) ?? null
  );
}

function trackName(track: RawTrack): string {
  if (typeof track.name === "string") return track.name;
  if (track.name?.simpleText) return track.name.simpleText;
  return track.name?.runs?.map((run) => run.text ?? "").join("") ?? "";
}

function sanitizeTracks(tracks: RawTrack[]): YouTubeCaptionTrack[] {
  return tracks.flatMap((track) => {
    if (!track.languageCode) return [];
    return [
      {
        languageCode: track.languageCode,
        kind: track.kind === "asr" ? "asr" : "standard",
        name: trackName(track),
        ...(track.baseUrl ? { baseUrl: track.baseUrl } : {}),
      },
    ];
  });
}

function readPlayerState(): YouTubeTrackInfo {
  const player = document.querySelector<YouTubePlayer>(
    YOUTUBE_SELECTORS.player,
  );
  const video = document.querySelector<HTMLVideoElement>(
    YOUTUBE_SELECTORS.video,
  );
  const captionContainer = document.querySelector<HTMLElement>(
    YOUTUBE_SELECTORS.captionContainer,
  );
  const videoData = player?.getVideoData?.();
  const urlVideoId = new URL(location.href).searchParams.get("v");
  const expectedVideoId = videoData?.video_id ?? urlVideoId;
  let activeTrack: RawTrack | null = null;
  let trackList: RawTrack[] = [];
  let responseTracks: RawTrack[] = [];

  try {
    const rawActive = player?.getOption?.("captions", "track");
    const rawList = player?.getOption?.("captions", "tracklist");
    if (rawActive && typeof rawActive === "object") {
      activeTrack = rawActive as RawTrack;
    }
    if (Array.isArray(rawList)) trackList = rawList as RawTrack[];
    const playerResponse = player?.getPlayerResponse?.();
    const globalResponse = globalPlayerResponse(expectedVideoId);
    const rawResponseTracks =
      playerResponse?.captions?.playerCaptionsTracklistRenderer
        ?.captionTracks ??
      globalResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
    if (Array.isArray(rawResponseTracks)) responseTracks = rawResponseTracks;
  } catch {
    // YouTube's player API is undocumented and may be temporarily unavailable.
  }

  return {
    videoId: videoData?.video_id ?? urlVideoId,
    title: videoData?.title ?? document.title.replace(/\s+- YouTube$/u, ""),
    activeLanguage: activeTrack?.languageCode ?? null,
    captionTracks: sanitizeTracks(
      responseTracks.length > 0 ? responseTracks : trackList,
    ),
    captionsVisible: Boolean(captionContainer?.innerText.trim()),
    currentTime: player?.getCurrentTime?.() ?? video?.currentTime ?? 0,
  };
}

function publishState(): void {
  window.postMessage(
    {
      source: YOUTUBE_BRIDGE_SOURCE,
      type: YOUTUBE_BRIDGE_EVENT,
      payload: readPlayerState(),
    },
    location.origin,
  );
}

function activateSpanishTrack(languageCode: string, kind: string): void {
  if (!/^es(?:-|$)/iu.test(languageCode)) return;
  const player = document.querySelector<YouTubePlayer>(
    YOUTUBE_SELECTORS.player,
  );
  if (!player?.setOption) return;
  let trackList: RawTrack[] = [];
  try {
    const rawList = player.getOption?.("captions", "tracklist");
    if (Array.isArray(rawList)) trackList = rawList as RawTrack[];
    const requested = choosePlayerCaptionTrack(
      trackList,
      languageCode,
      kind as "asr" | "standard",
    );
    const applyTrack = (): void => {
      player.loadModule?.("captions");
      player.setOption?.(
        "captions",
        "track",
        requested ?? { languageCode, kind },
      );
      window.setTimeout(publishState, 250);
    };
    const captionsButton = document.querySelector<HTMLButtonElement>(
      YOUTUBE_SELECTORS.captionsButton,
    );
    if (enableCaptionRendering(captionsButton)) {
      captionsEnabledByPinSpanish = true;
      window.setTimeout(applyTrack, 150);
      return;
    }
    applyTrack();
  } catch {
    // The timed-text loader remains the primary path if player control changes.
  }
}

function restoreCaptionState(): void {
  if (!captionsEnabledByPinSpanish) return;
  const captionsButton = document.querySelector<HTMLButtonElement>(
    YOUTUBE_SELECTORS.captionsButton,
  );
  restoreCaptionRendering(captionsButton, captionsEnabledByPinSpanish);
  captionsEnabledByPinSpanish = false;
}

function handleControlMessage(event: MessageEvent): void {
  if (
    event.source !== window ||
    event.origin !== location.origin ||
    event.data?.source !== YOUTUBE_BRIDGE_SOURCE ||
    ![YOUTUBE_CONTROL_EVENT, YOUTUBE_RESTORE_EVENT].includes(event.data?.type)
  ) {
    return;
  }
  if (event.data.type === YOUTUBE_RESTORE_EVENT) {
    restoreCaptionState();
    return;
  }
  const languageCode = event.data.payload?.languageCode;
  const kind = event.data.payload?.kind;
  if (typeof languageCode !== "string" || !["asr", "standard"].includes(kind)) {
    return;
  }
  activateSpanishTrack(languageCode, kind);
}

const interval = window.setInterval(publishState, 1000);
window.addEventListener("yt-navigate-finish", publishState);
window.addEventListener("yt-page-data-updated", publishState);
window.addEventListener("message", handleControlMessage);
window.addEventListener("DOMContentLoaded", publishState, { once: true });
window.addEventListener(
  "pagehide",
  () => {
    restoreCaptionState();
    window.clearInterval(interval);
    window.removeEventListener("yt-navigate-finish", publishState);
    window.removeEventListener("yt-page-data-updated", publishState);
    window.removeEventListener("message", handleControlMessage);
  },
  { once: true },
);

publishState();
