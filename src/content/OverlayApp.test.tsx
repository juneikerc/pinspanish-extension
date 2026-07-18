import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { OverlayApp } from "./OverlayApp";
import type { OverlayAppProps } from "./OverlayApp";

const baseProps: OverlayAppProps = {
  settings: { enabled: true, showEnglish: true, subtitleSize: "medium" },
  state: { enabled: true, status: "ready" },
  subtitle: {
    english: "We keep moving little by little.",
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
  it("renders distinct bilingual subtitle roles", () => {
    render(<OverlayApp {...baseProps} />);
    expect(screen.getByText("English · support")).toBeVisible();
    expect(screen.getByText(baseProps.subtitle?.english ?? "")).toBeVisible();
    expect(screen.getByText("Spanish · original")).toBeVisible();
    expect(
      screen.getByLabelText(`Spanish caption: ${baseProps.subtitle?.spanish}`),
    ).toHaveAttribute("lang", "es");
  });

  it("selects a word and saves it with complete bilingual context", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue({ status: "saved", entry: {} });
    render(<OverlayApp {...baseProps} onSave={onSave} />);
    await user.click(screen.getByRole("button", { name: "Select adelante" }));
    expect(await screen.findByText("forward")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save phrase" }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        spanish: "adelante",
        englishExpression: "forward",
        englishSubtitle: "We keep moving little by little.",
        spanishSubtitle: "Seguimos adelante poco a poco.",
        videoId: "abc",
        timestamp: 31.2,
      }),
    );
    expect(await screen.findByText("Saved in this browser.")).toBeVisible();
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
    await user.click(screen.getByRole("button", { name: "Save phrase" }));
    expect(
      await screen.findByText("This phrase is already in your list."),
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
