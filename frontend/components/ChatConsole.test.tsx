import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type ChatMessage, type DraftState, postChat } from "@/lib/api";
import { emptyGenericDoc } from "@/lib/documents";
import { createEmptyNda } from "@/lib/nda";
import { ChatConsole } from "./ChatConsole";

vi.mock("@/lib/api", () => ({ postChat: vi.fn() }));

const mockedPostChat = vi.mocked(postChat);

const emptyDraft = (): DraftState => ({
  docId: "mutual-nda",
  nda: createEmptyNda(),
  generic: emptyGenericDoc(),
});

beforeEach(() => {
  mockedPostChat.mockReset();
});

/** Mirrors how app/draft/page.tsx owns the transcript + document state. */
function Harness({ onDraft }: { onDraft?: (d: DraftState) => void }) {
  const [draft, setDraft] = useState<DraftState>(emptyDraft);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  return (
    <ChatConsole
      draft={draft}
      onDraftChange={(d) => {
        setDraft(d);
        onDraft?.(d);
      }}
      messages={messages}
      onMessagesChange={setMessages}
    />
  );
}

describe("ChatConsole", () => {
  it("opens by asking which document to draft", () => {
    render(<Harness />);
    expect(screen.getByText(/what kind of agreement/i)).toBeInTheDocument();
  });

  it("sends a message and applies the returned draft", async () => {
    const user = userEvent.setup();
    const nextNda = { ...createEmptyNda(), governingLaw: "Delaware" };
    mockedPostChat.mockResolvedValue({
      reply: "Thanks — noted.",
      docId: "mutual-nda",
      nda: nextNda,
      generic: emptyGenericDoc(),
    });
    const onDraft = vi.fn();

    render(<Harness onDraft={onDraft} />);

    await user.type(
      screen.getByRole("textbox", { name: /message the drafting assistant/i }),
      "Governing law is Delaware",
    );
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(screen.getByText("Governing law is Delaware")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText("Thanks — noted.")).toBeInTheDocument(),
    );
    expect(onDraft).toHaveBeenCalledWith(
      expect.objectContaining({ docId: "mutual-nda", nda: nextNda }),
    );
    expect(mockedPostChat).toHaveBeenCalledWith(
      [{ role: "user", content: "Governing law is Delaware" }],
      expect.anything(),
      expect.anything(),
    );
  });

  it("shows a retry affordance when the request fails", async () => {
    const user = userEvent.setup();
    mockedPostChat.mockRejectedValueOnce(new Error("boom"));

    render(<Harness />);

    await user.type(
      screen.getByRole("textbox", { name: /message the drafting assistant/i }),
      "hi",
    );
    await user.click(screen.getByRole("button", { name: /send/i }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/couldn.t reach/i),
    );

    mockedPostChat.mockResolvedValueOnce({
      reply: "back now",
      docId: "mutual-nda",
      nda: createEmptyNda(),
      generic: emptyGenericDoc(),
    });
    await user.click(screen.getByRole("button", { name: /try again/i }));
    await waitFor(() =>
      expect(screen.getByText("back now")).toBeInTheDocument(),
    );
  });

  it("returns focus to the input after a reply lands", async () => {
    const user = userEvent.setup();
    mockedPostChat.mockResolvedValue({
      reply: "ok",
      docId: "mutual-nda",
      nda: createEmptyNda(),
      generic: emptyGenericDoc(),
    });

    render(<Harness />);
    const box = screen.getByRole("textbox", {
      name: /message the drafting assistant/i,
    });

    await user.type(box, "hello");
    await user.click(screen.getByRole("button", { name: /send/i }));

    await waitFor(() => expect(box).toHaveFocus());
  });
});
