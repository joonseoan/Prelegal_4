import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  type StandardTermsToken,
  createEmptyNda,
  standardTermsValues,
} from "@/lib/nda";
import { renderRichText } from "./RichText";

const values = (
  overrides: Partial<Record<StandardTermsToken, string>> = {},
): Record<StandardTermsToken, string> => ({
  ...standardTermsValues(createEmptyNda()),
  ...overrides,
});

const draw = (text: string, v = values()) =>
  render(<p data-testid="out">{renderRichText(text, v)}</p>);

describe("renderRichText", () => {
  it("passes plain text through untouched", () => {
    const { getByTestId, container } = draw("Just a sentence, nothing special.");
    expect(getByTestId("out")).toHaveTextContent(
      "Just a sentence, nothing special.",
    );
    expect(container.querySelectorAll(".ph")).toHaveLength(0);
    expect(container.querySelector("strong")).toBeNull();
  });

  it("renders **bold** runs as <strong>", () => {
    const { container } = draw("See **Section 9** for details.");
    const strong = container.querySelector("strong");
    expect(strong).not.toBeNull();
    expect(strong).toHaveTextContent("Section 9");
    expect(container).toHaveTextContent("See Section 9 for details.");
  });

  it("renders a filled {{token}} as plain value text", () => {
    const { container } = draw("used for the {{purpose}}.", values({ purpose: "a deal" }));
    const ph = container.querySelector(".ph");
    expect(ph).toHaveClass("is-filled");
    expect(ph).toHaveTextContent("a deal");
  });

  it("renders an empty {{token}} as its prompt", () => {
    const { container } = draw("used for the {{purpose}}.", values({ purpose: "" }));
    const ph = container.querySelector(".ph");
    expect(ph).toHaveClass("is-empty");
    expect(ph).toHaveTextContent("the purpose");
  });

  it("resolves camelCase tokens (regression: {{mndaTerm}} / {{confTerm}})", () => {
    const { container, getByTestId } = draw(
      "expires at the end of the {{mndaTerm}}; survives for the {{confTerm}}.",
    );
    // No raw braces leak into the output.
    expect(getByTestId("out").textContent).not.toContain("{{");
    const phs = container.querySelectorAll(".ph");
    expect(phs).toHaveLength(2);
    expect(phs[0]).toHaveTextContent("1 year from the Effective Date");
    expect(phs[1]).toHaveTextContent(/no longer a trade secret/);
  });

  it("keeps mixed tokens, bold and text in order", () => {
    const { getByTestId, container } = draw(
      "**Governing Law.** The laws of {{law}} apply in {{juris}}.",
      values({ law: "Delaware", juris: "New Castle County" }),
    );
    expect(getByTestId("out").textContent).toBe(
      "Governing Law. The laws of Delaware apply in New Castle County.",
    );
    expect(container.querySelector("strong")).toHaveTextContent("Governing Law.");
    expect(container.querySelectorAll(".ph")).toHaveLength(2);
  });

  it("handles a token at the very start and end of the string", () => {
    const { container } = draw("{{law}} and {{juris}}", values({ law: "DE", juris: "NCC" }));
    const phs = container.querySelectorAll(".ph");
    expect(phs).toHaveLength(2);
    expect(phs[0]).toHaveTextContent("DE");
    expect(phs[1]).toHaveTextContent("NCC");
  });
});
