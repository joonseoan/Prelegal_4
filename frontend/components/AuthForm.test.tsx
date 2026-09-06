import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { signin } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { AuthForm } from "./AuthForm";

const { push, replace, nextParam } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  nextParam: { value: "next=/documents" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(nextParam.value),
}));

vi.mock("@/lib/api", () => {
  class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }
  return {
    ApiError,
    signin: vi.fn(),
    signup: vi.fn(),
    signout: vi.fn(),
    fetchMe: vi.fn(),
  };
});

const renderForm = () =>
  render(
    <AuthProvider>
      <AuthForm mode="signin" />
    </AuthProvider>,
  );

beforeEach(() => {
  window.localStorage.clear();
  nextParam.value = "next=/documents";
});

describe("AuthForm", () => {
  it("signs in and redirects to the requested next page", async () => {
    vi.mocked(signin).mockResolvedValue({
      id: 1,
      email: "casey@example.com",
      token: "tok",
    });
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email"), "casey@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(vi.mocked(signin)).toHaveBeenCalledWith(
      "casey@example.com",
      "correct horse",
    );
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/documents"));
  });

  it("ignores an external `next` and falls back to /draft", async () => {
    nextParam.value = "next=https://evil.example/phish";
    vi.mocked(signin).mockResolvedValue({
      id: 1,
      email: "casey@example.com",
      token: "tok",
    });
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email"), "casey@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/draft"));
    expect(replace).not.toHaveBeenCalledWith("https://evil.example/phish");
  });

  it("redirects away when the visitor is already signed in", async () => {
    window.localStorage.setItem("prelegal.token", "tok");
    const api = await import("@/lib/api");
    vi.mocked(api.fetchMe).mockResolvedValue({ id: 1, email: "casey@example.com" });
    renderForm();

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/documents"));
    expect(vi.mocked(api.signin)).not.toHaveBeenCalled();
  });

  it("surfaces the server's error and stays on the form", async () => {
    const { ApiError } = await import("@/lib/api");
    vi.mocked(signin).mockRejectedValue(
      new ApiError(401, "invalid email or password"),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Email"), "casey@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /invalid email or password/i,
    );
    expect(replace).not.toHaveBeenCalled();
  });
});
