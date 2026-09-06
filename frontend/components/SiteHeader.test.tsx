import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchMe } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { SiteHeader } from "./SiteHeader";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  signin: vi.fn(),
  signup: vi.fn(),
  signout: vi.fn().mockResolvedValue(undefined),
  fetchMe: vi.fn(),
}));

const renderHeader = () =>
  render(
    <AuthProvider>
      <SiteHeader active="draft" />
    </AuthProvider>,
  );

beforeEach(() => {
  window.localStorage.clear();
});

describe("SiteHeader", () => {
  it("offers sign in and account creation when signed out", async () => {
    renderHeader();
    await waitFor(() =>
      expect(screen.getByRole("link", { name: /sign in/i })).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("link", { name: /create account/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /sign out/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Draft" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("shows the signed-in email and a sign-out control", async () => {
    window.localStorage.setItem("prelegal.token", "tok");
    vi.mocked(fetchMe).mockResolvedValue({ id: 1, email: "casey@example.com" });
    renderHeader();

    await screen.findByText("casey@example.com");
    expect(
      screen.getByRole("button", { name: /sign out/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /create account/i }),
    ).not.toBeInTheDocument();
  });

  it("sends the user to the sign-in page on sign out", async () => {
    window.localStorage.setItem("prelegal.token", "tok");
    vi.mocked(fetchMe).mockResolvedValue({ id: 1, email: "casey@example.com" });
    const user = userEvent.setup();
    renderHeader();

    await user.click(await screen.findByRole("button", { name: /sign out/i }));

    expect(replace).toHaveBeenCalledWith("/signin");
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /sign out/i }),
      ).not.toBeInTheDocument(),
    );
  });
});
