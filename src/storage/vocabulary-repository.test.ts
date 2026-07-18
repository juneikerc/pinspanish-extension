import {
  DATABASE_VERSION,
  openVocabularyDatabase,
  VocabularyRepository,
} from "./vocabulary-repository";
import type { VocabularyDraft } from "../types";

const draft: VocabularyDraft = {
  spanish: "seguir adelante",
  englishSubtitle: "We just have to keep moving.",
  spanishSubtitle: "Solo tenemos que seguir adelante.",
  videoId: "video-1",
  videoTitle: "Keep going",
  videoUrl: "https://www.youtube.com/watch?v=video-1",
  timestamp: 42.4,
};

describe("VocabularyRepository", () => {
  let databaseName: string;
  let repository: VocabularyRepository;

  beforeEach(() => {
    databaseName = `pinspanish-test-${crypto.randomUUID()}`;
    repository = new VocabularyRepository(() =>
      openVocabularyDatabase(databaseName),
    );
  });

  afterEach(async () => {
    await repository.close();
    indexedDB.deleteDatabase(databaseName);
    vi.useRealTimers();
  });

  it("creates the versioned schema and required indexes", async () => {
    const database = await openVocabularyDatabase(databaseName);
    expect(database.version).toBe(DATABASE_VERSION);
    expect(Array.from(database.objectStoreNames)).toEqual(["vocabulary"]);
    const transaction = database.transaction("vocabulary");
    expect(Array.from(transaction.store.indexNames).sort()).toEqual([
      "by-created-at",
      "by-dedupe-key",
      "by-normalized-spanish",
      "by-video-id",
    ]);
    await transaction.done;
    database.close();
  });

  it("saves and retrieves a complete entry", async () => {
    const result = await repository.save(draft);
    expect(result.status).toBe("saved");
    if (result.status !== "saved") throw new Error("Expected a saved entry");
    expect(result.entry).toMatchObject({
      spanish: "seguir adelante",
      normalizedSpanish: "seguir adelante",
      englishSubtitle: draft.englishSubtitle,
      spanishSubtitle: draft.spanishSubtitle,
      videoId: "video-1",
      timestamp: 42.4,
    });
    expect(await repository.list()).toEqual([result.entry]);
    await expect(repository.count()).resolves.toBe(1);
  });

  it("orders entries by creation date, newest first", async () => {
    await repository.save({ ...draft, spanish: "primero" });
    await new Promise((resolve) => setTimeout(resolve, 5));
    await repository.save({
      ...draft,
      spanish: "segundo",
      englishSubtitle: "A second context",
      spanishSubtitle: "Un segundo contexto",
    });
    expect((await repository.list()).map((entry) => entry.spanish)).toEqual([
      "segundo",
      "primero",
    ]);
  });

  it("prevents accidental duplicates but permits a meaningful new context", async () => {
    const first = await repository.save(draft);
    const duplicate = await repository.save({
      ...draft,
      spanish: "  SEGUIR   ADELANTE ",
    });
    expect(duplicate.status).toBe("duplicate");
    if (first.status === "saved" && duplicate.status === "duplicate") {
      expect(duplicate.entry.id).toBe(first.entry.id);
    }
    const newContext = await repository.save({
      ...draft,
      englishSubtitle: "Keep moving even when it is difficult.",
      spanishSubtitle: "Sigue adelante incluso cuando sea difícil.",
    });
    expect(newContext.status).toBe("saved");
    await expect(repository.count()).resolves.toBe(2);
  });

  it("deletes one entry and clears all entries", async () => {
    const first = await repository.save(draft);
    await repository.save({
      ...draft,
      spanish: "poco a poco",
      englishSubtitle: "Little by little",
    });
    if (first.status !== "saved") throw new Error("Expected saved entry");
    await repository.delete(first.entry.id);
    await expect(repository.count()).resolves.toBe(1);
    await repository.clear();
    await expect(repository.list()).resolves.toEqual([]);
  });

  it("surfaces database and transaction setup failures", async () => {
    const failing = new VocabularyRepository(async () => {
      throw new Error("IndexedDB unavailable");
    });
    await expect(failing.save(draft)).rejects.toThrow("IndexedDB unavailable");
  });
});
