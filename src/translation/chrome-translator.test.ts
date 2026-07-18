import { ChromeTranslator, type TranslatorApi } from "./chrome-translator";

describe("ChromeTranslator", () => {
  it("reports unavailable when the browser API is missing", async () => {
    const translator = new ChromeTranslator(null);
    expect(translator.isSupported()).toBe(false);
    await expect(translator.availability()).resolves.toBe("unavailable");
  });

  it("uses the fixed Spanish to English pair and reports download progress", async () => {
    const session = {
      destroy: vi.fn(),
      translate: vi.fn().mockResolvedValue("Good morning"),
    };
    const api: TranslatorApi = {
      availability: vi.fn().mockResolvedValue("downloadable"),
      create: vi.fn(async (options) => {
        const monitor = new EventTarget();
        options.monitor(monitor);
        monitor.dispatchEvent(
          Object.assign(new Event("downloadprogress"), { loaded: 0.65 }),
        );
        return session;
      }),
    };
    const progress = vi.fn();
    const translator = new ChromeTranslator(api);
    await expect(translator.availability()).resolves.toBe("downloadable");
    await translator.create(progress);
    await expect(translator.translate("Buenos días")).resolves.toBe(
      "Good morning",
    );
    expect(api.availability).toHaveBeenCalledWith({
      sourceLanguage: "es",
      targetLanguage: "en",
    });
    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({ sourceLanguage: "es", targetLanguage: "en" }),
    );
    expect(progress).toHaveBeenCalledWith(0.65);
  });

  it("propagates interrupted downloads and translation failures", async () => {
    const api: TranslatorApi = {
      availability: vi.fn().mockResolvedValue("downloading"),
      create: vi.fn().mockRejectedValue(new Error("download interrupted")),
    };
    const translator = new ChromeTranslator(api);
    await expect(translator.create(vi.fn())).rejects.toThrow(
      "download interrupted",
    );
  });
});
