import { openDB, type DBSchema, type IDBPDatabase } from "idb";

import type {
  SaveVocabularyResult,
  VocabularyDraft,
  VocabularyEntry,
} from "../types";
import { normalizeForComparison, normalizeWhitespace } from "../lib/text";

export const DATABASE_NAME = "pinspanish-vocabulary";
export const DATABASE_VERSION = 1;
export const VOCABULARY_STORE = "vocabulary";

interface PinSpanishDatabase extends DBSchema {
  vocabulary: {
    key: string;
    value: VocabularyEntry;
    indexes: {
      "by-created-at": string;
      "by-dedupe-key": string;
      "by-normalized-spanish": string;
      "by-video-id": string;
    };
  };
}

export type OpenVocabularyDatabase = () => Promise<
  IDBPDatabase<PinSpanishDatabase>
>;

export function openVocabularyDatabase(
  databaseName = DATABASE_NAME,
): Promise<IDBPDatabase<PinSpanishDatabase>> {
  return openDB<PinSpanishDatabase>(databaseName, DATABASE_VERSION, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        const store = database.createObjectStore(VOCABULARY_STORE, {
          keyPath: "id",
        });
        store.createIndex("by-created-at", "createdAt");
        store.createIndex("by-dedupe-key", "dedupeKey", { unique: true });
        store.createIndex("by-normalized-spanish", "normalizedSpanish");
        store.createIndex("by-video-id", "videoId");
      }
    },
  });
}

export function createDedupeKey(draft: VocabularyDraft): string {
  return [
    normalizeForComparison(draft.spanish),
    draft.videoId,
    normalizeForComparison(draft.spanishSubtitle),
  ].join("|");
}

export class VocabularyRepository {
  private databasePromise: Promise<IDBPDatabase<PinSpanishDatabase>> | null =
    null;

  constructor(
    private readonly openDatabase: OpenVocabularyDatabase = openVocabularyDatabase,
  ) {}

  private database(): Promise<IDBPDatabase<PinSpanishDatabase>> {
    this.databasePromise ??= this.openDatabase();
    return this.databasePromise;
  }

  async save(draft: VocabularyDraft): Promise<SaveVocabularyResult> {
    const database = await this.database();
    const dedupeKey = createDedupeKey(draft);
    const transaction = database.transaction(VOCABULARY_STORE, "readwrite");
    const existing = await transaction.store
      .index("by-dedupe-key")
      .get(dedupeKey);

    if (existing) {
      await transaction.done;
      return { status: "duplicate", entry: existing };
    }

    const entry: VocabularyEntry = {
      ...draft,
      spanish: normalizeWhitespace(draft.spanish),
      normalizedSpanish: normalizeForComparison(draft.spanish),
      dedupeKey,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    await transaction.store.add(entry);
    await transaction.done;
    return { status: "saved", entry };
  }

  async list(): Promise<VocabularyEntry[]> {
    const database = await this.database();
    const entries = await database.getAllFromIndex(
      VOCABULARY_STORE,
      "by-created-at",
    );
    return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async count(): Promise<number> {
    const database = await this.database();
    return database.count(VOCABULARY_STORE);
  }

  async delete(id: string): Promise<void> {
    const database = await this.database();
    await database.delete(VOCABULARY_STORE, id);
  }

  async clear(): Promise<void> {
    const database = await this.database();
    await database.clear(VOCABULARY_STORE);
  }

  async close(): Promise<void> {
    if (!this.databasePromise) return;
    const database = await this.databasePromise;
    database.close();
    this.databasePromise = null;
  }
}
