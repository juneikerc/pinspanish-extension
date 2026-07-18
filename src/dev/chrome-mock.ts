import type { OverlayStatus, VocabularyEntry } from "../types";

if (
  import.meta.env.DEV &&
  (!("chrome" in globalThis) || !globalThis.chrome?.runtime?.id)
) {
  const params = new URLSearchParams(location.search);
  const overlayStatus = (params.get("state") ?? "ready") as OverlayStatus;
  const enabled = params.get("enabled") !== "0";
  const seededEntry: VocabularyEntry = {
    id: "dev-entry",
    spanish: "seguir adelante",
    normalizedSpanish: "seguir adelante",
    dedupeKey: "dev-key",
    englishExpression: "keep going",
    englishSubtitle: "We just have to keep moving, little by little.",
    spanishSubtitle: "Solo tenemos que seguir adelante, poco a poco.",
    videoId: "dev-video",
    videoTitle: "A calm conversation about learning",
    videoUrl: "https://www.youtube.com/watch?v=dev-video",
    timestamp: 65,
    createdAt: "2026-07-18T12:00:00.000Z",
  };
  const stored: Record<string, unknown> = {
    enabled,
    showEnglish: true,
    subtitleSize: "medium",
  };

  const chromeMock = {
    runtime: {
      getURL: (path: string) => new URL(`/${path}`, location.origin).toString(),
      sendMessage: async (request: { type: string }) => {
        if (request.type === "vocabulary:count") {
          return { ok: true, data: params.get("seed") === "1" ? 1 : 0 };
        }
        if (request.type === "vocabulary:list") {
          return {
            ok: true,
            data: params.get("seed") === "1" ? [seededEntry] : [],
          };
        }
        return { ok: true, data: undefined };
      },
    },
    storage: {
      local: {
        get: async (defaults: object) => ({ ...defaults, ...stored }),
        set: async (items: object) => Object.assign(stored, items),
      },
    },
    tabs: {
      query: async () => [
        { id: 1, url: "https://www.youtube.com/watch?v=dev-video" },
      ],
      sendMessage: async () => ({
        ok: true,
        state: {
          enabled,
          status: overlayStatus,
          downloadProgress: overlayStatus === "downloading" ? 0.62 : undefined,
        },
      }),
    },
  };

  Object.defineProperty(globalThis, "chrome", {
    configurable: true,
    value: chromeMock,
  });
}
