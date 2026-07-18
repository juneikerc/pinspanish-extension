import { classifyTrack, getVideoId } from "./youtube-caption-adapter";
import type { YouTubeTrackInfo } from "../types";

const base: YouTubeTrackInfo = {
  videoId: "abc",
  title: "A video",
  activeLanguage: null,
  captionTracks: [],
  captionsVisible: false,
  currentTime: 0,
};

describe("YouTube caption metadata", () => {
  it("reads the video id from a watch URL", () => {
    expect(getVideoId("https://www.youtube.com/watch?v=abc123&t=3")).toBe(
      "abc123",
    );
    expect(getVideoId("https://www.youtube.com/")).toBeNull();
  });

  it("distinguishes visible Spanish, transcript fallback, and missing Spanish", () => {
    expect(
      classifyTrack({
        ...base,
        activeLanguage: "es-MX",
        captionTracks: [],
        captionsVisible: true,
      }),
    ).toBe("spanish_active");
    expect(
      classifyTrack({
        ...base,
        captionTracks: [
          {
            languageCode: "es",
            kind: "asr",
            name: "Spanish (automatic)",
            baseUrl: `${location.origin}/api/timedtext?v=abc&lang=es`,
          },
        ],
      }),
    ).toBe("spanish_transcript");
    expect(
      classifyTrack({
        ...base,
        captionTracks: [
          { languageCode: "fr", kind: "standard", name: "French" },
        ],
      }),
    ).toBe("no_spanish_transcript");
  });
});
