import type { ModelAvailability } from "../types";

export interface TranslationSession {
  translate(text: string, options?: { signal?: AbortSignal }): Promise<string>;
  destroy(): void;
}

export interface TranslatorApi {
  availability(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<ModelAvailability>;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor(monitor: EventTarget): void;
  }): Promise<TranslationSession>;
}

function browserTranslatorApi(): TranslatorApi | null {
  const candidate = globalThis as typeof globalThis & {
    Translator?: TranslatorApi;
  };
  return candidate.Translator ?? null;
}

export class ChromeTranslator {
  private session: TranslationSession | null = null;

  constructor(
    private readonly api: TranslatorApi | null = browserTranslatorApi(),
  ) {}

  isSupported(): boolean {
    return this.api !== null;
  }

  async availability(): Promise<ModelAvailability> {
    if (!this.api) return "unavailable";
    return this.api.availability({
      sourceLanguage: "es",
      targetLanguage: "en",
    });
  }

  async create(onProgress: (progress: number) => void): Promise<void> {
    if (!this.api) throw new Error("The Translator API is not supported.");
    this.destroy();
    this.session = await this.api.create({
      sourceLanguage: "es",
      targetLanguage: "en",
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => {
          const loaded = "loaded" in event ? Number(event.loaded) : 0;
          onProgress(Math.max(0, Math.min(1, loaded)));
        });
      },
    });
  }

  async translate(text: string, signal?: AbortSignal): Promise<string> {
    if (!this.session) throw new Error("The translator is not ready.");
    return this.session.translate(text, { signal });
  }

  destroy(): void {
    this.session?.destroy();
    this.session = null;
  }
}
