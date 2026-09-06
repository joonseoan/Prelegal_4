import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchMe, signin, signout } from "@/lib/api";
import { AuthProvider, useAuth } from "./auth";

vi.mock("@/lib/api", () => ({
  signin: vi.fn(),
  signup: vi.fn(),
  signout: vi.fn().mockResolvedValue(undefined),
  fetchMe: vi.fn(),
}));

function Probe() {
  const { user, ready, signIn, signOut } = useAuth();
  return (
    <div>
      <p>ready:{String(ready)}</p>
      <p>user:{user?.email ?? "none"}</p>
      <button onClick={() => void signIn("casey@example.com", "correct horse")}>
        in
      </button>
      <button onClick={signOut}>out</button>
    </div>
  );
}

const renderProbe = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

beforeEach(() => {
  window.localStorage.clear();
});

describe("AuthProvider", () => {
  it("signs in, persists the token, and signs back out", async () => {
    vi.mocked(signin).mockResolvedValue({
      id: 1,
      email: "casey@example.com",
      token: "tok-1",
    });
    const user = userEvent.setup();
    renderProbe();
    await screen.findByText("ready:true");

    await user.click(screen.getByRole("button", { name: "in" }));

    await screen.findByText("user:casey@example.com");
    expect(vi.mocked(signin)).toHaveBeenCalledWith(
      "casey@example.com",
      "correct horse",
    );
    expect(window.localStorage.getItem("prelegal.token")).toBe("tok-1");

    await user.click(screen.getByRole("button", { name: "out" }));
    await screen.findByText("user:none");
    expect(window.localStorage.getItem("prelegal.token")).toBeNull();
    expect(vi.mocked(signout)).toHaveBeenCalledWith("tok-1");
  });

  it("restores a session from a stored token", async () => {
    window.localStorage.setItem("prelegal.token", "tok-saved");
    vi.mocked(fetchMe).mockResolvedValue({ id: 2, email: "dana@example.com" });
    renderProbe();

    await screen.findByText("user:dana@example.com");
    expect(vi.mocked(fetchMe)).toHaveBeenCalledWith("tok-saved");
  });

  it("drops a stored token the server rejects", async () => {
    window.localStorage.setItem("prelegal.token", "tok-bad");
    vi.mocked(fetchMe).mockRejectedValue(new Error("401"));
    renderProbe();

    await waitFor(() =>
      expect(screen.getByText("ready:true")).toBeInTheDocument(),
    );
    expect(window.localStorage.getItem("prelegal.token")).toBeNull();
    expect(screen.getByText("user:none")).toBeInTheDocument();
  });
});
