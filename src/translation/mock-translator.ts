import type { ModelAvailability } from "../types";
import type { TranslationSession, TranslatorApi } from "./chrome-translator";

const DEFAULT_TRANSLATIONS: Record<string, string> = {
  "Buenos días": "Good morning",
  "¿Cómo estás?": "How are you?",
  "Estoy aprendiendo español": "I am learning Spanish",
};

export class MockTranslatorApi implements TranslatorApi {
  constructor(
    private readonly state: ModelAvailability = "available",
    private readonly translations = DEFAULT_TRANSLATIONS,
  ) {}

  async availability(): Promise<ModelAvailability> {
    return this.state;
  }

  async create(options: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor(monitor: EventTarget): void;
  }): Promise<TranslationSession> {
    const monitor = new EventTarget();
    options.monitor(monitor);
    if (this.state === "downloadable" || this.state === "downloading") {
      for (const loaded of [0.25, 0.6, 1]) {
        monitor.dispatchEvent(
          Object.assign(new Event("downloadprogress"), { loaded }),
        );
      }
    }
    return {
      destroy() {},
      translate: async (text) => this.translations[text] ?? `[en] ${text}`,
    };
  }
}
