import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import DraftPage from "./page";

describe("draft page", () => {
  it("renders the chat console and the live document", () => {
    const { container } = render(<DraftPage />);

    expect(
      screen.getByRole("button", { name: /download pdf/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send/i }),
    ).toBeInTheDocument();
    expect(container.querySelector(".doc-title")).toHaveTextContent(
      "Mutual Non-Disclosure Agreement",
    );
    expect(container.querySelectorAll(".clause")).toHaveLength(11);
  });
});
