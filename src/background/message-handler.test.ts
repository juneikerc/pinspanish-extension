import { createBackgroundMessageHandler } from "./message-handler";
import { VocabularyRepository } from "../storage/vocabulary-repository";
import type { VocabularyDraft } from "../types";

const draft: VocabularyDraft = {
  spanish: "poco a poco",
  englishSubtitle: "Little by little",
  spanishSubtitle: "Poco a poco",
  videoId: "abc",
  videoTitle: "A video",
  videoUrl: "https://www.youtube.com/watch?v=abc",
  timestamp: 12,
};

describe("background message handler", () => {
  it("routes typed vocabulary messages to the repository", async () => {
    const entry = {
      ...draft,
      id: "entry-1",
      normalizedSpanish: "poco a poco",
      dedupeKey: "key",
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const repository = {
      save: vi.fn().mockResolvedValue({ status: "saved", entry }),
      list: vi.fn().mockResolvedValue([entry]),
      count: vi.fn().mockResolvedValue(1),
      delete: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    } as unknown as VocabularyRepository;
    const handle = createBackgroundMessageHandler(repository);

    await expect(
      handle({ type: "vocabulary:save", draft }),
    ).resolves.toMatchObject({ ok: true, data: { status: "saved" } });
    await expect(handle({ type: "vocabulary:list" })).resolves.toEqual({
      ok: true,
      data: [entry],
    });
    await expect(handle({ type: "vocabulary:count" })).resolves.toEqual({
      ok: true,
      data: 1,
    });
    await handle({ type: "vocabulary:delete", id: "entry-1" });
    await handle({ type: "vocabulary:clear" });
    expect(repository.delete).toHaveBeenCalledWith("entry-1");
    expect(repository.clear).toHaveBeenCalledOnce();
  });

  it("returns a safe error response when a transaction fails", async () => {
    const repository = {
      count: vi.fn().mockRejectedValue(new Error("transaction failed")),
    } as unknown as VocabularyRepository;
    const handle = createBackgroundMessageHandler(repository);
    await expect(handle({ type: "vocabulary:count" })).resolves.toEqual({
      ok: false,
      error: "transaction failed",
    });
  });
});
