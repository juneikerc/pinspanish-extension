import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { sendBackgroundMessage } from "../messaging/runtime";
import type { VocabularyEntry } from "../types";
import { sourceUrl, VocabularyApp } from "./VocabularyApp";

vi.mock("../messaging/runtime", () => ({
  sendBackgroundMessage: vi.fn(),
}));

const sendMessageMock = vi.mocked(sendBackgroundMessage);

const entry: VocabularyEntry = {
  id: "entry-1",
  spanish: "seguir adelante",
  normalizedSpanish: "seguir adelante",
  dedupeKey: "key",
  englishExpression: "keep going",
  englishSubtitle: "We just have to keep moving.",
  spanishSubtitle: "Solo tenemos que seguir adelante.",
  videoId: "abc",
  videoTitle: "Keep moving",
  videoUrl: "https://www.youtube.com/watch?v=abc",
  timestamp: 65.8,
  createdAt: "2026-01-03T00:00:00.000Z",
};

describe("VocabularyApp", () => {
  beforeEach(() => sendMessageMock.mockReset());

  it("shows the saved-vocabulary empty state", async () => {
    sendMessageMock.mockResolvedValue({ ok: true, data: [] });
    render(<VocabularyApp />);
    expect(
      await screen.findByText("Your saved Spanish will appear here."),
    ).toBeVisible();
    expect(
      screen.getByText(
        "Save a word or phrase from a Spanish subtitle to revisit it later.",
      ),
    ).toBeVisible();
  });

  it("does not show an empty English-support context", async () => {
    sendMessageMock.mockResolvedValue({
      ok: true,
      data: [{ ...entry, englishSubtitle: "" }],
    });
    render(<VocabularyApp />);
    expect(await screen.findByText("Spanish · original")).toBeVisible();
    expect(screen.queryByText("English · support")).not.toBeInTheDocument();
  });

  it("renders bilingual context and a timestamped source link", async () => {
    sendMessageMock.mockResolvedValue({ ok: true, data: [entry] });
    render(<VocabularyApp />);
    expect(await screen.findByText("seguir adelante")).toHaveAttribute(
      "lang",
      "es",
    );
    expect(screen.getByText(entry.englishSubtitle)).toBeVisible();
    expect(screen.getByText("keep going")).toBeVisible();
    expect(screen.getByText(entry.spanishSubtitle)).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Watch from 1:05/ }),
    ).toHaveAttribute("href", sourceUrl(entry));
  });

  it("removes one phrase from the rendered list", async () => {
    const user = userEvent.setup();
    sendMessageMock
      .mockResolvedValueOnce({ ok: true, data: [entry] })
      .mockResolvedValueOnce({ ok: true, data: undefined });
    render(<VocabularyApp />);
    await user.click(
      await screen.findByRole("button", { name: "Remove seguir adelante" }),
    );
    await waitFor(() => {
      expect(screen.queryByText("seguir adelante")).not.toBeInTheDocument();
    });
    expect(sendMessageMock).toHaveBeenLastCalledWith({
      type: "vocabulary:delete",
      id: "entry-1",
    });
  });

  it("requires explicit confirmation before clearing everything", async () => {
    const user = userEvent.setup();
    sendMessageMock
      .mockResolvedValueOnce({ ok: true, data: [entry] })
      .mockResolvedValueOnce({ ok: true, data: undefined });
    render(<VocabularyApp />);
    await user.click(await screen.findByRole("button", { name: "Clear all" }));
    expect(screen.getByText("Remove every saved item?")).toBeVisible();
    expect(sendMessageMock).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Yes, clear all" }));
    expect(
      await screen.findByText("All items were removed from Saved Spanish."),
    ).toBeVisible();
    expect(sendMessageMock).toHaveBeenLastCalledWith({
      type: "vocabulary:clear",
    });
  });
});
