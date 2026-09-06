import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DraftDisclaimer } from "./DraftDisclaimer";

describe("DraftDisclaimer", () => {
  it("states that the document is a draft for legal review", () => {
    render(<DraftDisclaimer />);
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent(/draft . subject to legal review/i);
    expect(note).toHaveTextContent(/not legal advice/i);
  });
});
