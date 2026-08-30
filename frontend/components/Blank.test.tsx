import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Blank } from "./Blank";

describe("Blank", () => {
  it("shows the prompt and is-empty class when value is blank", () => {
    const { container } = render(<Blank value="" prompt="fill in state" />);
    const span = container.querySelector("span")!;
    expect(span).toHaveClass("ph", "is-empty");
    expect(span).not.toHaveClass("is-filled");
    expect(span).toHaveTextContent("fill in state");
  });

  it("treats a whitespace-only value as empty", () => {
    const { container } = render(<Blank value="   " prompt="fill in state" />);
    expect(container.querySelector("span")).toHaveClass("is-empty");
  });

  it("shows the value and is-filled class when value is present", () => {
    const { container } = render(<Blank value="Delaware" prompt="fill in state" />);
    const span = container.querySelector("span")!;
    expect(span).toHaveClass("ph", "is-filled");
    expect(span).not.toHaveClass("is-empty");
    expect(span).toHaveTextContent("Delaware");
  });

  describe("flash on fill", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("adds .flash when it goes empty → filled, then clears it", () => {
      const { container, rerender } = render(
        <Blank value="" prompt="fill in state" />,
      );
      expect(container.querySelector("span")).not.toHaveClass("flash");

      rerender(<Blank value="Delaware" prompt="fill in state" />);
      expect(container.querySelector("span")).toHaveClass("flash");

      act(() => {
        vi.advanceTimersByTime(250);
      });
      expect(container.querySelector("span")).not.toHaveClass("flash");
    });

    it("does not flash on first render when already filled", () => {
      const { container } = render(
        <Blank value="Delaware" prompt="fill in state" />,
      );
      expect(container.querySelector("span")).not.toHaveClass("flash");
    });
  });
});
