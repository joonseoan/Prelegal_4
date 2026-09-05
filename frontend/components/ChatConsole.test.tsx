import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { postChat } from "@/lib/api";
import { createEmptyNda } from "@/lib/nda";
import { ChatConsole } from "./ChatConsole";

vi.mock("@/lib/api", () => ({ postChat: vi.fn() }));

const mockedPostChat = vi.mocked(postChat);

beforeEach(() => {
  mockedPostChat.mockReset();
});

describe("ChatConsole", () => {
  it("opens with an assistant question", () => {
    render(<ChatConsole nda={createEmptyNda()} onNdaChange={() => {}} />);
    expect(screen.getByText(/who are the two parties/i)).toBeInTheDocument();
  });

  it("sends a message and applies the returned NDA", async () => {
    const user = userEvent.setup();
    const nextNda = { ...createEmptyNda(), governingLaw: "Delaware" };
    mockedPostChat.mockResolvedValue({ reply: "Thanks — noted.", nda: nextNda });
    const onNdaChange = vi.fn();

    render(<ChatConsole nda={createEmptyNda()} onNdaChange={onNdaChange} />);

    await user.type(
      screen.getByRole("textbox", { name: /message the drafting assistant/i }),
      "Governing law is Delaware",
    );
    await user.click(screen.getByRole("button", { name: /send/i }));

    expect(screen.getByText("Governing law is Delaware")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText("Thanks — noted.")).toBeInTheDocument(),
    );
    expect(onNdaChange).toHaveBeenCalledWith(nextNda);
    expect(mockedPostChat).toHaveBeenCalledWith(
      [
        expect.objectContaining({ role: "assistant" }),
        { role: "user", content: "Governing law is Delaware" },
      ],
      expect.anything(),
    );
  });

  it("shows a retry affordance when the request fails", async () => {
    const user = userEvent.setup();
    mockedPostChat.mockRejectedValueOnce(new Error("boom"));

    render(<ChatConsole nda={createEmptyNda()} onNdaChange={() => {}} />);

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
