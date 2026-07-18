export function enableCaptionRendering(
  button: HTMLButtonElement | null,
): boolean {
  if (button?.getAttribute("aria-pressed") !== "false") return false;
  button.click();
  return true;
}

export function restoreCaptionRendering(
  button: HTMLButtonElement | null,
  enabledByPinSpanish: boolean,
): void {
  if (enabledByPinSpanish && button?.getAttribute("aria-pressed") === "true") {
    button.click();
  }
}
