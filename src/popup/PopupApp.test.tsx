import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  sendBackgroundMessage,
  sendContentMessage,
} from "../messaging/runtime";
import { getSettings, setSettings } from "../settings/settings-store";
import { PopupApp } from "./PopupApp";

vi.mock("../messaging/runtime", () => ({
  sendBackgroundMessage: vi.fn(),
  sendContentMessage: vi.fn(),
}));

vi.mock("../settings/settings-store", () => ({
  getSettings: vi.fn(),
  setSettings: vi.fn(),
}));

const getSettingsMock = vi.mocked(getSettings);
const setSettingsMock = vi.mocked(setSettings);
const sendBackgroundMock = vi.mocked(sendBackgroundMessage);
const sendContentMock = vi.mocked(sendContentMessage);

describe("PopupApp", () => {
  const query = vi.fn();

  beforeEach(() => {
    getSettingsMock.mockReset();
    setSettingsMock.mockReset();
    sendBackgroundMock.mockReset();
    sendContentMock.mockReset();
    query.mockReset();
    getSettingsMock.mockResolvedValue({
      enabled: false,
      showEnglish: true,
      subtitleSize: "medium",
    });
    setSettingsMock.mockResolvedValue(undefined);
    sendBackgroundMock.mockResolvedValue({ ok: true, data: 3 });
    query.mockResolvedValue([
      {
        id: 12,
        url: "https://www.youtube.com/watch?v=abc",
      },
    ]);
    sendContentMock.mockResolvedValue({
      ok: true,
      state: { enabled: false, status: "off" },
    });
    vi.stubGlobal("chrome", {
      runtime: { getURL: (path: string) => `chrome-extension://test/${path}` },
      tabs: { query },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("toggles translation and reports the change to the active YouTube tab", async () => {
    const user = userEvent.setup();
    sendContentMock
      .mockResolvedValueOnce({
        ok: true,
        state: { enabled: false, status: "off" },
      })
      .mockResolvedValueOnce({
        ok: true,
        state: { enabled: true, status: "needs_activation" },
      });
    render(<PopupApp />);
    const toggle = await screen.findByRole("switch", {
      name: "English support",
    });
    await user.click(toggle);
    await waitFor(() => {
      expect(setSettingsMock).toHaveBeenCalledWith({
        enabled: true,
        showEnglish: true,
        subtitleSize: "medium",
      });
    });
    expect(sendContentMock).toHaveBeenLastCalledWith(12, {
      type: "overlay:settings-updated",
      settings: {
        enabled: true,
        showEnglish: true,
        subtitleSize: "medium",
      },
    });
    expect(
      await screen.findByText(
        "Click Start translation on the video to enable English support.",
      ),
    ).toBeVisible();
  });

  it("shows unsupported Translator API state without blaming the learner", async () => {
    sendContentMock.mockResolvedValue({
      ok: true,
      state: { enabled: true, status: "unsupported" },
    });
    render(<PopupApp />);
    expect(
      await screen.findByText(
        "Translation is not supported in this version of Chrome.",
      ),
    ).toBeVisible();
  });

  it("guides the learner when the active tab is not a YouTube video", async () => {
    query.mockResolvedValue([{ id: 2, url: "https://pinspanish.org" }]);
    sendContentMock.mockRejectedValue(new Error("No content script"));
    render(<PopupApp />);
    expect(
      await screen.findByText(
        "Open a YouTube video with Spanish subtitles to begin.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("switch", { name: "English support" }),
    ).toBeEnabled();
  });

  it("connects when Chrome hides the active tab URL", async () => {
    query.mockResolvedValue([{ id: 12 }]);
    render(<PopupApp />);
    expect(await screen.findByText("PinSpanish is off.")).toBeVisible();
    expect(
      screen.getByRole("switch", { name: "English support" }),
    ).toBeEnabled();
  });

  it("renders the saved count and local vocabulary link", async () => {
    render(<PopupApp />);
    expect(
      await screen.findByText("3 saved items in this browser"),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: /Saved Spanish/ })).toHaveAttribute(
      "href",
      "chrome-extension://test/vocabulary.html",
    );
  });
});
