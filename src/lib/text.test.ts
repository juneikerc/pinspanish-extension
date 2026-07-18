import {
  isWordToken,
  normalizeCaption,
  normalizeForComparison,
  stableHash,
  tokenizeSpanish,
} from "./text";

describe("text normalization", () => {
  it("normalizes caption whitespace and zero-width characters", () => {
    expect(normalizeCaption("  Good\u200b   morning\nthere ")).toBe(
      "Good morning there",
    );
  });

  it("normalizes Spanish values for duplicate comparison", () => {
    expect(normalizeForComparison("  Buenos   DÍAS ")).toBe("buenos días");
  });

  it("tokenizes words without losing punctuation or spacing", () => {
    const tokens = tokenizeSpanish("¿Cómo estás, María?");
    expect(tokens.join("")).toBe("¿Cómo estás, María?");
    expect(tokens.filter(isWordToken)).toEqual(["Cómo", "estás", "María"]);
  });

  it("creates stable, content-sensitive hashes", () => {
    expect(stableHash("same")).toBe(stableHash("same"));
    expect(stableHash("same")).not.toBe(stableHash("different"));
  });
});
