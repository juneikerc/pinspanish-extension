import { CaptionStabilizer } from "./caption-stabilizer";
import type { CaptionCue } from "../types";

describe("CaptionStabilizer", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const seed = {
    videoId: "video-1",
    startTime: 4.25,
    observedAt: 100,
    id: (text: string) => `cue:${text}`,
  };

  it("waits for an incremental caption to settle and emits only the full cue", () => {
    const cues: CaptionCue[] = [];
    const stabilizer = new CaptionStabilizer((cue) => cues.push(cue), 200);
    stabilizer.push("I am", seed);
    vi.advanceTimersByTime(100);
    stabilizer.push("I am learning", seed);
    vi.advanceTimersByTime(199);
    expect(cues).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(cues.map((cue) => cue.text)).toEqual(["I am learning"]);
  });

  it("suppresses duplicate stable cues", () => {
    const cues: CaptionCue[] = [];
    const stabilizer = new CaptionStabilizer((cue) => cues.push(cue), 10);
    stabilizer.push("Good morning", seed);
    vi.runAllTimers();
    stabilizer.push("  Good  morning ", seed);
    vi.runAllTimers();
    expect(cues).toHaveLength(1);
  });

  it("drops pending fragments after reset", () => {
    const callback = vi.fn();
    const stabilizer = new CaptionStabilizer(callback, 10);
    stabilizer.push("stale cue", seed);
    stabilizer.reset();
    vi.runAllTimers();
    expect(callback).not.toHaveBeenCalled();
  });
});
