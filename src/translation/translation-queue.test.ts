import { TranslationQueue } from "./translation-queue";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, reject, resolve };
}

describe("TranslationQueue", () => {
  it("processes translations sequentially and preserves request order", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const translate = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const queue = new TranslationQueue({ translate });
    queue.beginSession("video-1");

    const firstResult = queue.request("First cue", "video-1");
    const secondResult = queue.request("Second cue", "video-1");
    await Promise.resolve();
    expect(translate).toHaveBeenCalledTimes(1);

    first.resolve("Primera frase");
    await firstResult;
    await Promise.resolve();
    expect(translate).toHaveBeenCalledTimes(2);
    second.resolve("Segunda frase");
    await expect(secondResult).resolves.toMatchObject({
      kind: "translated",
      text: "Segunda frase",
    });
  });

  it("suppresses duplicate in-flight requests", async () => {
    const pending = deferred<string>();
    const translate = vi.fn().mockReturnValue(pending.promise);
    const queue = new TranslationQueue({ translate });
    queue.beginSession("video-1");
    const one = queue.request("Same cue", "video-1");
    const two = queue.request(" Same   cue ", "video-1");
    expect(one).toBe(two);
    pending.resolve("La misma frase");
    await Promise.all([one, two]);
    expect(translate).toHaveBeenCalledTimes(1);
  });

  it("returns cached translations without calling the provider again", async () => {
    const translate = vi.fn().mockResolvedValue("Hola");
    const queue = new TranslationQueue({ translate });
    queue.beginSession("video-1");
    await queue.request("Hello", "video-1");
    await expect(queue.request("hello", "video-1")).resolves.toEqual({
      kind: "translated",
      text: "Hola",
      cached: true,
    });
    expect(translate).toHaveBeenCalledTimes(1);
  });

  it("invalidates stale results after a video change", async () => {
    const pending = deferred<string>();
    const queue = new TranslationQueue({
      translate: vi.fn().mockReturnValue(pending.promise),
    });
    queue.beginSession("video-1");
    const result = queue.request("Old cue", "video-1");
    await Promise.resolve();
    queue.beginSession("video-2");
    pending.resolve("Frase anterior");
    await expect(result).resolves.toEqual({ kind: "stale" });
  });

  it("recovers after a translation failure", async () => {
    const translate = vi
      .fn()
      .mockRejectedValueOnce(new Error("model interrupted"))
      .mockResolvedValueOnce("Funciona");
    const queue = new TranslationQueue({ translate });
    queue.beginSession("video-1");
    await expect(queue.request("Broken", "video-1")).resolves.toEqual({
      kind: "error",
      error: "model interrupted",
    });
    await expect(queue.request("Works", "video-1")).resolves.toMatchObject({
      kind: "translated",
      text: "Funciona",
    });
  });
});
