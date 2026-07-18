export function normalizeWhitespace(value: string): string {
  return value.normalize("NFKC").replace(/\s+/gu, " ").trim();
}

export function normalizeForComparison(value: string): string {
  return normalizeWhitespace(value).toLocaleLowerCase("es");
}

export function normalizeCaption(value: string): string {
  return normalizeWhitespace(value.replace(/\u200b/gu, ""));
}

export function stableHash(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function tokenizeSpanish(value: string): string[] {
  return (
    value.match(/[\p{L}\p{M}\d]+(?:['’][\p{L}\p{M}]+)?|[^\p{L}\p{M}\d]+/gu) ??
    []
  );
}

export function isWordToken(value: string): boolean {
  return /[\p{L}\p{M}\d]/u.test(value);
}
