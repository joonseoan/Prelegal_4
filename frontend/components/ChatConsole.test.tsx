import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type ChatMessage, postChat } from "@/lib/api";
import { createEmptyNda, type NdaData } from "@/lib/nda";
import { ChatConsole } from "./ChatConsole";

vi.mock("@/lib/api", () => ({ postChat: vi.fn() }));

const mockedPostChat = vi.mocked(postChat);

beforeEach(() => {
  mockedPostChat.mockReset();
});

/** Mirrors how app/draft/page.tsx owns the transcript + document state. */
function Harness({ onNda }: { onNda?: (n: NdaData) => void }) {
  const [nda, setNda] = useState<NdaData>(createEmptyNda());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  return (
    <ChatConsole
      nda={nda}
      onNdaChange={(n) => {
        setNda(n);
        onNda?.(n);
      }}
      messages={messages}
      onMessagesChange={setMessages}
    />
  );
}

describe("ChatConsole", () => {
  it("opens with an assistant question", () => {
    render(<Harness />);
    expect(screen.getByText(/who are the two parties/i)).toBeInTheDocument();
  });

  it("sends a message and applies the returned NDA", async () => {
    const user = userEvent.setup();
    const nextNda = { ...createEmptyNda(), governingLaw: "Delaware" };
    mockedPostChat.mockResolvedValue({ reply: "Thanks — noted.", nda: nextNda });
    const onNda = vi.fn();

    render(<Harness onNda={onNda} />);

    await user.type(
      screen.getByRole("textbox", { name: /message the drafting assistant/i }),
      "Governing law is Delaware",
    );
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(screen.getByText("Governing law is Delaware")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText("Thanks — noted.")).toBeInTheDocument(),
    );
    expect(onNda).toHaveBeenCalledWith(nextNda);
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
      nda: createEmptyNda(),
    });
    await user.click(screen.getByRole("button", { name: /try again/i }));
    await waitFor(() =>
      expect(screen.getByText("back now")).toBeInTheDocument(),
    );
  });
});
