import {
  enableCaptionRendering,
  restoreCaptionRendering,
} from "./player-caption-rendering";

describe("player caption rendering", () => {
  it("turns CC on only when YouTube has it off", () => {
    const button = document.createElement("button");
    button.setAttribute("aria-pressed", "false");
    const click = vi.spyOn(button, "click");

    expect(enableCaptionRendering(button)).toBe(true);
    expect(click).toHaveBeenCalledOnce();

    button.setAttribute("aria-pressed", "true");
    expect(enableCaptionRendering(button)).toBe(false);
    expect(click).toHaveBeenCalledOnce();
  });

  it("restores CC off only when PinSpanish enabled it", () => {
    const button = document.createElement("button");
    button.setAttribute("aria-pressed", "true");
    const click = vi.spyOn(button, "click");

    restoreCaptionRendering(button, false);
    expect(click).not.toHaveBeenCalled();

    restoreCaptionRendering(button, true);
    expect(click).toHaveBeenCalledOnce();
  });
});
