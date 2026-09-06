import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import DraftPage from "./page";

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

    await user.click(
      screen.getByRole("button", { name: /switch to manual entry/i }),
    );
    // manual form is now shown, chat is gone
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send/i })).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /switch to ai chat/i }),
    );
    expect(screen.getByRole("button", { name: /send/i })).toBeInTheDocument();
  });

  it("keeps the document when switching modes", async () => {
    const user = userEvent.setup();
    const { container } = render(<DraftPage />);

    await user.click(
      screen.getByRole("button", { name: /switch to manual entry/i }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Purpose" }),
      "evaluating a deal",
    );
    await user.click(
      screen.getByRole("button", { name: /switch to ai chat/i }),
    );

    expect(container.querySelector(".sheet")).toHaveTextContent(
      "evaluating a deal",
    );
  });
});
