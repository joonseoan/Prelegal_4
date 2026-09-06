import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "@/lib/auth";
import Home from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
}));

const renderHome = () => render(<Home />, { wrapper: AuthProvider });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("splash landing", () => {
  it("shows the wordmark and a CTA into the drafter", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    renderHome();

    expect(screen.getByRole("link", { name: "Prelegal" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("link", { name: /start drafting/i }),
    ).toHaveAttribute("href", "/draft");
    expect(screen.getByText(/backend: checking/i)).toBeInTheDocument();
  });

  it("reports the backend as online when /health resolves ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    renderHome();

    await waitFor(() =>
      expect(screen.getByText(/backend: online/i)).toBeInTheDocument(),
    );
  });

  it("reports the backend as offline when /health rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("no route")));
    renderHome();

    await waitFor(() =>
      expect(screen.getByText(/backend: offline/i)).toBeInTheDocument(),
    );
  });
});
