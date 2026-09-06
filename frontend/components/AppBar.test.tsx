import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppBar } from "./AppBar";

const noop = () => {};

describe("AppBar", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn() }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.theme;
  });

  it("renders the wordmark and the Download PDF action", () => {
    render(<AppBar mode="ai" onModeChange={noop} onDownload={noop} />);
    expect(screen.getByText("legal")).toBeInTheDocument(); // Pre<b>legal</b>
    expect(
      screen.getByRole("button", { name: /download pdf/i }),
    ).toBeInTheDocument();
  });

  it("calls onDownload when Download PDF is clicked", () => {
    const onDownload = vi.fn();
    render(<AppBar mode="ai" onModeChange={noop} onDownload={onDownload} />);
    fireEvent.click(screen.getByRole("button", { name: /download pdf/i }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it("toggles the document theme between the clicks", () => {
    render(<AppBar mode="ai" onModeChange={noop} onDownload={noop} />);
    const toggle = screen.getByRole("button", { name: /switch colou?r theme/i });

    expect(document.documentElement.dataset.theme).toBeUndefined();
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe("dark");
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("reports the chosen draft mode from the segmented control", () => {
    const onModeChange = vi.fn();
    render(<AppBar mode="ai" onModeChange={onModeChange} onDownload={noop} />);

    const ai = screen.getByRole("button", { name: "AI" });
    const manual = screen.getByRole("button", { name: "Manual" });
    expect(ai).toHaveAttribute("aria-pressed", "true");
    expect(manual).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(manual);
    expect(onModeChange).toHaveBeenCalledWith("manual");
  });

  it("shows the chip for the active document type", () => {
    const { container, rerender } = render(
      <AppBar mode="ai" onModeChange={noop} onDownload={noop} docId="sla" />,
    );
    expect(container.querySelector(".doc-chip")).toHaveTextContent("SLA");

    rerender(
      <AppBar
        mode="ai"
        onModeChange={noop}
        onDownload={noop}
        docId="ai-addendum"
      />,
    );
    expect(container.querySelector(".doc-chip")).toHaveTextContent("AI Addendum");
  });

  it("offers the document-type picker only in manual mode", () => {
    const onDocIdChange = vi.fn();
    const { rerender } = render(
      <AppBar
        mode="ai"
        onModeChange={noop}
        onDownload={noop}
        docId="mutual-nda"
        onDocIdChange={onDocIdChange}
      />,
    );
    expect(
      screen.queryByRole("combobox", { name: /document type/i }),
    ).not.toBeInTheDocument();

    rerender(
      <AppBar
        mode="manual"
        onModeChange={noop}
        onDownload={noop}
        docId="mutual-nda"
        onDocIdChange={onDocIdChange}
      />,
    );
    fireEvent.change(
      screen.getByRole("combobox", { name: /document type/i }),
      { target: { value: "sla" } },
    );
    expect(onDocIdChange).toHaveBeenCalledWith("sla");
  });
});
