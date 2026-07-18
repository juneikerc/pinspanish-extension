import { NativeCaptionController } from "./native-caption-controller";

describe("NativeCaptionController", () => {
  it("replaces native captions visually and restores accessibility state", () => {
    document.body.innerHTML = `
      <div id="movie_player">
        <div class="ytp-caption-window-container"></div>
        <div class="ytp-caption-window-container" aria-hidden="false"></div>
      </div>
    `;
    const player = document.querySelector<HTMLElement>("#movie_player");
    if (!player) throw new Error("Missing player fixture");
    const captions = Array.from(
      player.querySelectorAll<HTMLElement>(".ytp-caption-window-container"),
    );
    const controller = new NativeCaptionController();

    controller.hide(player);
    expect(player).toHaveClass("pinspanish-native-captions-hidden");
    const replacementStyle = document.querySelector<HTMLStyleElement>(
      "#pinspanish-native-caption-style",
    );
    expect(replacementStyle).toBeTruthy();
    expect(replacementStyle?.textContent).toContain("opacity: 0");
    expect(replacementStyle?.textContent).not.toContain("visibility: hidden");
    expect(captions[0]).toHaveAttribute("aria-hidden", "true");
    expect(captions[1]).toHaveAttribute("aria-hidden", "true");

    controller.restore();
    expect(player).not.toHaveClass("pinspanish-native-captions-hidden");
    expect(captions[0]).not.toHaveAttribute("aria-hidden");
    expect(captions[1]).toHaveAttribute("aria-hidden", "false");
    expect(
      document.querySelector("#pinspanish-native-caption-style"),
    ).toBeNull();
  });
});
