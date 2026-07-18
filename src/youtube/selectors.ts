export const YOUTUBE_SELECTORS = {
  player: "#movie_player",
  video: "video.html5-main-video",
  captionContainer: ".ytp-caption-window-container",
  captionWindow: ".ytp-caption-window-bottom, .ytp-caption-window-rollup",
  captionSegment: ".ytp-caption-segment",
  captionsButton: ".ytp-subtitles-button",
  title:
    "h1.ytd-watch-metadata yt-formatted-string, h1.title yt-formatted-string",
} as const;

export const YOUTUBE_BRIDGE_SOURCE = "pinspanish-youtube-bridge";
export const YOUTUBE_BRIDGE_EVENT = "track-state";
export const YOUTUBE_CONTROL_EVENT = "activate-spanish-track";
export const YOUTUBE_RESTORE_EVENT = "restore-caption-state";
