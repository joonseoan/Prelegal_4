import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { postChat } from "@/lib/api";
import { createEmptyNda } from "@/lib/nda";
import DraftPage from "./page";

vi.mock("@/lib/api", () => ({ postChat: vi.fn() }));

const mockedPostChat = vi.mocked(postChat);

describe("draft page", () => {
  it("shows the AI chat by default alongside the live document", () => {
    const { container } = render(<DraftPage />);

    expect(
      screen.getByRole("button", { name: /download pdf/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send/i })).toBeInTheDocument();
    expect(screen.queryByText("01")).not.toBeInTheDocument();
    expect(container.querySelector(".doc-title")).toHaveTextContent(
      "Mutual Non-Disclosure Agreement",
    );
    expect(container.querySelectorAll(".clause")).toHaveLength(11);
  });

  it("toggles between AI chat and the manual form", async () => {
    const user = userEvent.setup();
    render(<DraftPage />);

    await user.click(screen.getByRole("button", { name: "Manual" }));
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "AI" }));
    expect(screen.getByRole("button", { name: /send/i })).toBeInTheDocument();
  });

  it("keeps the document and the transcript when switching modes", async () => {
    const user = userEvent.setup();
    mockedPostChat.mockResolvedValue({
      reply: "Noted.",
      nda: createEmptyNda(),
    });
    const { container } = render(<DraftPage />);

    await user.type(
      screen.getByRole("textbox", { name: /message the drafting assistant/i }),
      "hello there",
    );
    await user.click(screen.getByRole("button", { name: /send/i }));

    await user.click(screen.getByRole("button", { name: "Manual" }));
    await user.type(
      screen.getByRole("textbox", { name: "Purpose" }),
      "evaluating a deal",
    );
    await user.click(screen.getByRole("button", { name: "AI" }));

    expect(container.querySelector(".sheet")).toHaveTextContent(
      "evaluating a deal",
    );
    // transcript survived the round trip through Manual mode
    expect(screen.getByText("hello there")).toBeInTheDocument();
  });

  it("drops an in-flight reply that lands after switching to Manual", async () => {
    const user = userEvent.setup();
    let resolvePending: (v: { reply: string; nda: ReturnType<typeof createEmptyNda> }) => void = () => {};
    mockedPostChat.mockReturnValue(
      new Promise((r) => {
        resolvePending = r;
      }),
    );
    const { container } = render(<DraftPage />);

    await user.type(
      screen.getByRole("textbox", { name: /message the drafting assistant/i }),
      "Acme and Beta",
    );
    await user.click(screen.getByRole("button", { name: /send/i }));

    await user.click(screen.getByRole("button", { name: "Manual" }));
    await user.type(
      screen.getByRole("textbox", { name: "Purpose" }),
      "manual purpose",
    );

    resolvePending({
      reply: "done",
      nda: { ...createEmptyNda(), purpose: "AI PURPOSE" },
    });
    await Promise.resolve();

    expect(container.querySelector(".sheet")).toHaveTextContent("manual purpose");
    expect(container.querySelector(".sheet")).not.toHaveTextContent("AI PURPOSE");
  });
});
