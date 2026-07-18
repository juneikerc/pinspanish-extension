import { errorMessage } from "../messaging/runtime";
import { normalizeCaption, normalizeForComparison } from "../lib/text";

export interface TranslationProvider {
  translate(text: string, signal?: AbortSignal): Promise<string>;
}

export type TranslationResult =
  | { kind: "translated"; text: string; cached: boolean }
  | { kind: "stale" }
  | { kind: "error"; error: string };

export class TranslationQueue {
  private cache = new Map<string, string>();
  private inFlight = new Map<string, Promise<TranslationResult>>();
  private tail: Promise<void> = Promise.resolve();
  private generation = 0;
  private sessionId = "";
  private controller = new AbortController();

  constructor(
    private readonly provider: TranslationProvider,
    private readonly cacheLimit = 240,
  ) {}

  beginSession(sessionId: string): void {
    this.generation += 1;
    this.sessionId = sessionId;
    this.controller.abort();
    this.controller = new AbortController();
    this.inFlight.clear();
  }

  request(text: string, sessionId: string): Promise<TranslationResult> {
    const normalizedText = normalizeCaption(text);
    const cacheKey = normalizeForComparison(normalizedText);
    const generation = this.generation;

    if (sessionId !== this.sessionId || !normalizedText) {
      return Promise.resolve({ kind: "stale" });
    }

    const cached = this.cache.get(cacheKey);
    if (cached) {
      return Promise.resolve({
        kind: "translated",
        text: cached,
        cached: true,
      });
    }

    const requestKey = `${generation}:${cacheKey}`;
    const duplicate = this.inFlight.get(requestKey);
    if (duplicate) return duplicate;

    const task = this.tail.then(async (): Promise<TranslationResult> => {
      if (generation !== this.generation || sessionId !== this.sessionId) {
        return { kind: "stale" };
      }
      try {
        const translated = normalizeCaption(
          await this.provider.translate(normalizedText, this.controller.signal),
        );
        if (generation !== this.generation || sessionId !== this.sessionId) {
          return { kind: "stale" };
        }
        this.remember(cacheKey, translated);
        return { kind: "translated", text: translated, cached: false };
      } catch (error) {
        if (
          generation !== this.generation ||
          sessionId !== this.sessionId ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return { kind: "stale" };
        }
        return { kind: "error", error: errorMessage(error) };
      }
    });

    this.inFlight.set(requestKey, task);
    this.tail = task.then(() => undefined);
    void task.then(() => this.inFlight.delete(requestKey));
    return task;
  }

  clearCache(): void {
    this.cache.clear();
  }

  private remember(key: string, value: string): void {
    if (this.cache.has(key)) this.cache.delete(key);
    this.cache.set(key, value);
    const oldest = this.cache.keys().next().value as string | undefined;
    if (this.cache.size > this.cacheLimit && oldest) this.cache.delete(oldest);
  }
}
