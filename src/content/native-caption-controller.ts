import { YOUTUBE_SELECTORS } from "../youtube/selectors";

const HIDDEN_CLASS = "pinspanish-native-captions-hidden";
const PREVIOUS_ARIA_ATTRIBUTE = "data-pinspanish-previous-aria-hidden";

export class NativeCaptionController {
  private style: HTMLStyleElement | null = null;

  hide(player: HTMLElement): void {
    if (!this.style) {
      const style = document.createElement("style");
      style.id = "pinspanish-native-caption-style";
      style.textContent = `
        #movie_player.${HIDDEN_CLASS} .ytp-caption-window-container {
          opacity: 0 !important;
          pointer-events: none !important;
        }
      `;
      document.documentElement.append(style);
      this.style = style;
    }

    document
      .querySelectorAll<HTMLElement>(`.${HIDDEN_CLASS}`)
      .forEach((element) => {
        if (element !== player) element.classList.remove(HIDDEN_CLASS);
      });
    player.classList.add(HIDDEN_CLASS);
    player
      .querySelectorAll<HTMLElement>(YOUTUBE_SELECTORS.captionContainer)
      .forEach((container) => {
        if (!container.hasAttribute(PREVIOUS_ARIA_ATTRIBUTE)) {
          container.setAttribute(
            PREVIOUS_ARIA_ATTRIBUTE,
            container.getAttribute("aria-hidden") ?? "__missing__",
          );
        }
        container.setAttribute("aria-hidden", "true");
      });
  }

  restore(): void {
    document
      .querySelectorAll<HTMLElement>(`.${HIDDEN_CLASS}`)
      .forEach((element) => element.classList.remove(HIDDEN_CLASS));
    document
      .querySelectorAll<HTMLElement>(`[${PREVIOUS_ARIA_ATTRIBUTE}]`)
      .forEach((container) => {
        const previous = container.getAttribute(PREVIOUS_ARIA_ATTRIBUTE);
        if (previous === "__missing__")
          container.removeAttribute("aria-hidden");
        else if (previous !== null)
          container.setAttribute("aria-hidden", previous);
        container.removeAttribute(PREVIOUS_ARIA_ATTRIBUTE);
      });
    this.style?.remove();
    this.style = null;
  }
}
