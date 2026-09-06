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

  it("flips the draft mode when the mode toggle is clicked", () => {
    const onModeChange = vi.fn();
    const { rerender } = render(
      <AppBar mode="ai" onModeChange={onModeChange} onDownload={noop} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /switch to manual entry/i }),
    );
    expect(onModeChange).toHaveBeenCalledWith("manual");

    rerender(
      <AppBar mode="manual" onModeChange={onModeChange} onDownload={noop} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /switch to ai chat/i }),
    );
    expect(onModeChange).toHaveBeenLastCalledWith("ai");
  });
});
