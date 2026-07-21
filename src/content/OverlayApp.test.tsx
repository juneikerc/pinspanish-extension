import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { OverlayApp } from "./OverlayApp";
import type { OverlayAppProps } from "./OverlayApp";

const baseProps: OverlayAppProps = {
  settings: { enabled: true, showEnglish: true, subtitleSize: "medium" },
  savedWords: {},
  state: { enabled: true, status: "ready" },
  subtitle: {
    english: "",
    spanish: "Seguimos adelante poco a poco.",
    videoId: "abc",
    videoTitle: "Keep moving",
    timestamp: 31.2,
  },
  onActivate: vi.fn(),
  onTranslateSelection: vi.fn().mockResolvedValue("forward"),
  onSave: vi.fn().mockResolvedValue({
    status: "saved",
    entry: {},
  }),
};

describe("OverlayApp", () => {
  it("shows Spanish without translating the complete line automatically", () => {
    render(<OverlayApp {...baseProps} />);
    expect(screen.getByText("Spanish · original")).toBeVisible();
    expect(screen.queryByText("English · support")).not.toBeInTheDocument();
    expect(baseProps.onTranslateSelection).not.toHaveBeenCalled();
    expect(
      screen.getByLabelText(`Spanish caption: ${baseProps.subtitle?.spanish}`),
    ).toHaveAttribute("lang", "es");
  });

  it("translates the complete line only from its dedicated button", async () => {
    const user = userEvent.setup();
    const onTranslateSelection = vi
      .fn()
      .mockResolvedValue("We keep moving little by little.");
    render(
      <OverlayApp {...baseProps} onTranslateSelection={onTranslateSelection} />,
    );
    expect(onTranslateSelection).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Translate line" }));
    expect(onTranslateSelection).toHaveBeenCalledWith(
      "Seguimos adelante poco a poco.",
    );
    expect(
      await screen.findByText("We keep moving little by little."),
    ).toBeVisible();
  });

  it("moves the overlay from its drag handle", () => {
    render(<OverlayApp {...baseProps} />);
    const handle = screen.getByRole("button", { name: "Move subtitles" });
    handle.setPointerCapture = vi.fn();

    fireEvent.pointerDown(handle, {
      button: 0,
      clientX: 100,
      clientY: 100,
      pointerId: 1,
    });
    fireEvent.pointerMove(handle, {
      clientX: 180,
      clientY: 145,
      pointerId: 1,
    });

    expect(
      screen.getByRole("region", {
        name: "PinSpanish subtitle translation",
      }),
    ).toHaveStyle({ transform: "translate3d(80px, 45px, 0)" });
  });

  it("selects a word and saves it with complete bilingual context", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue({ status: "saved", entry: {} });
    render(<OverlayApp {...baseProps} onSave={onSave} />);
    await user.click(screen.getByRole("button", { name: "Select adelante" }));
    expect(await screen.findByText("forward")).toBeVisible();
    expect(
      screen.getByRole("dialog", { name: "Translation for adelante" }),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save word" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        spanish: "adelante",
        englishExpression: "forward",
        englishSubtitle: "",
        spanishSubtitle: "Seguimos adelante poco a poco.",
        videoId: "abc",
        timestamp: 31.2,
      }),
    );
    expect(await screen.findByText("Saved in this browser.")).toBeVisible();
  });

  it("marks saved words and reuses their stored meaning", async () => {
    const user = userEvent.setup();
    const onTranslateSelection = vi.fn().mockResolvedValue("new translation");
    render(
      <OverlayApp
        {...baseProps}
        savedWords={{ adelante: "forward" }}
        onTranslateSelection={onTranslateSelection}
      />,
    );

    const savedWord = screen.getByRole("button", {
      name: "adelante, saved word",
    });
    expect(savedWord).toHaveClass("word--saved");
    await user.click(savedWord);
    expect(await screen.findByText("forward")).toBeVisible();
    expect(onTranslateSelection).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Saved" })).toBeDisabled();
  });

  it("uses Shift-click to extend the selection into an expression", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue({ status: "saved", entry: {} });
    render(<OverlayApp {...baseProps} onSave={onSave} />);
    await user.click(
      screen.getAllByRole("button", { name: "Select poco" })[0]!,
    );
    await user.keyboard("{Shift>}");
    await user.click(
      screen.getAllByRole("button", { name: "Select poco" })[1]!,
    );
    await user.keyboard("{/Shift}");
    await user.click(screen.getByRole("button", { name: "Save phrase" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ spanish: "poco a poco" }),
    );
  });

  it("shows calm duplicate feedback", async () => {
    const user = userEvent.setup();
    render(
      <OverlayApp
        {...baseProps}
        onSave={vi.fn().mockResolvedValue({ status: "duplicate", entry: {} })}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Select Seguimos" }));
    await user.click(screen.getByRole("button", { name: "Save word" }));
    expect(
      await screen.findByText("This word is already in your list."),
    ).toBeVisible();
  });

  it("renders unsupported and download states accessibly", () => {
    const { rerender } = render(
      <OverlayApp
        {...baseProps}
        state={{ enabled: true, status: "unsupported" }}
        subtitle={null}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Translation is not supported",
    );
    rerender(
      <OverlayApp
        {...baseProps}
        state={{
          enabled: true,
          status: "downloading",
          downloadProgress: 0.42,
        }}
        subtitle={null}
      />,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "42",
    );
  });
});
