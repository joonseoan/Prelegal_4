import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { type DraftState, postChat } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { emptyGenericDoc } from "@/lib/documents";
import { createEmptyNda } from "@/lib/nda";
import DraftPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/draft",
}));

vi.mock("@/lib/api", () => ({
  postChat: vi.fn(),
  getDocument: vi.fn(),
  saveDocument: vi.fn(),
  fetchMe: vi.fn(),
  signin: vi.fn(),
  signup: vi.fn(),
  signout: vi.fn(),
  API_BASE: "http://test",
}));

const mockedPostChat = vi.mocked(postChat);

const renderDraft = () => render(<DraftPage />, { wrapper: AuthProvider });

const reply = (over: Partial<DraftState> = {}) => ({
  reply: "Noted.",
  docId: "mutual-nda" as const,
  nda: createEmptyNda(),
  generic: emptyGenericDoc(),
  ...over,
});

describe("draft page", () => {
  it("shows the AI chat by default alongside the live document", () => {
    const { container } = renderDraft();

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
    renderDraft();

    await user.click(screen.getByRole("button", { name: "Manual" }));
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "AI" }));
    expect(screen.getByRole("button", { name: /send/i })).toBeInTheDocument();
  });

  it("keeps the document and the transcript when switching modes", async () => {
    const user = userEvent.setup();
    mockedPostChat.mockResolvedValue(reply());
    const { container } = renderDraft();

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
    let resolvePending: (v: ReturnType<typeof reply>) => void = () => {};
    mockedPostChat.mockReturnValue(
      new Promise((r) => {
        resolvePending = r;
      }),
    );
    const { container } = renderDraft();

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

    resolvePending(
      reply({ nda: { ...createEmptyNda(), purpose: "AI PURPOSE" } }),
    );
    await Promise.resolve();

    expect(container.querySelector(".sheet")).toHaveTextContent("manual purpose");
    expect(container.querySelector(".sheet")).not.toHaveTextContent("AI PURPOSE");
  });

  it("switches the whole document when a type is picked in Manual mode", async () => {
    const user = userEvent.setup();
    const { container } = renderDraft();

    await user.click(screen.getByRole("button", { name: "Manual" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: /document type/i }),
      "Design Partner Agreement",
    );

    expect(container.querySelector(".doc-title")).toHaveTextContent(
      "Design Partner Agreement",
    );
    // Key Terms form field + a clause unique to the Design Partner terms
    expect(screen.getByLabelText("Chosen Courts")).toBeInTheDocument();
    expect(container.querySelector(".sheet")).toHaveTextContent(
      "Design Partner Overview",
    );
    expect(container.querySelector(".doc-chip")).toHaveTextContent(
      "Design Partner",
    );
  });
});
