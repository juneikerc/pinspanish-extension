import type { CaptionCue } from "../types";
import { normalizeCaption } from "../lib/text";

type CueSeed = Omit<CaptionCue, "id" | "text"> & { id(text: string): string };

export class CaptionStabilizer {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending: { text: string; seed: CueSeed } | null = null;
  private lastEmitted = "";

  constructor(
    private readonly onStableCue: (cue: CaptionCue) => void,
    private readonly settleDelay = 220,
  ) {}

  push(rawText: string, seed: CueSeed): void {
    const text = normalizeCaption(rawText);
    if (!text || text === this.lastEmitted) return;
    this.pending = { text, seed };
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), this.settleDelay);
  }

  flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.pending || this.pending.text === this.lastEmitted) return;
    const { text, seed } = this.pending;
    this.pending = null;
    this.lastEmitted = text;
    this.onStableCue({ ...seed, id: seed.id(text), text });
  }

  reset(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending = null;
    this.lastEmitted = "";
  }
}
