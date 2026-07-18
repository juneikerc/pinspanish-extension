export interface PlayerCaptionTrack {
  languageCode?: string;
  kind?: string;
  vssId?: string;
}

export function choosePlayerCaptionTrack<T extends PlayerCaptionTrack>(
  tracks: T[],
  languageCode: string,
  kind: "asr" | "standard",
): T | null {
  const sameLanguage = tracks.filter(
    (track) => track.languageCode === languageCode,
  );
  return (
    sameLanguage.find((track) => {
      const inferredKind =
        track.kind === "asr" || track.vssId?.startsWith("a.")
          ? "asr"
          : "standard";
      return inferredKind === kind;
    }) ??
    sameLanguage[0] ??
    null
  );
}
