import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Home from "./page";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("splash landing", () => {
  it("shows the mark and a CTA into the drafter", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<Home />);

    expect(screen.getByRole("img", { name: /prelegal/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /enter prelegal/i })).toHaveAttribute(
      "href",
      "/draft",
    );
    expect(screen.getByText(/backend: checking/i)).toBeInTheDocument();
  });

  it("reports the backend as online when /health resolves ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    render(<Home />);

    await waitFor(() =>
      expect(screen.getByText(/backend: online/i)).toBeInTheDocument(),
    );
  });

  it("reports the backend as offline when /health rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("no route")));
    render(<Home />);

    await waitFor(() =>
      expect(screen.getByText(/backend: offline/i)).toBeInTheDocument(),
    );
  });
});
