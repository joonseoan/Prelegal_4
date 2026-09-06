import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DOCUMENTS, emptyGenericDoc, type GenericDoc } from "@/lib/documents";
import { GenericInstrument } from "./GenericInstrument";

const doc = DOCUMENTS["design-partner"];

const filled = (): GenericDoc => ({
  ...emptyGenericDoc(),
  values: { provider: "Acme, Inc.", partner: "Northwind LLC", term: "12 months" },
  party1: { ...emptyGenericDoc().party1, company: "Acme, Inc." },
});

describe("GenericInstrument", () => {
  it("renders the title, the Key Terms and the attribution", () => {
    const { container } = render(
      <GenericInstrument doc={doc} value={emptyGenericDoc()} />,
    );
    expect(container.querySelector(".doc-title")).toHaveTextContent(
      "Design Partner Agreement",
    );
    expect(container.querySelector(".cp-h")).toHaveTextContent("Key Terms");
    expect(container.querySelector(".doc-foot")).toHaveTextContent("CC BY 4.0");
  });

  it("never leaks a raw {{token}} into the document", () => {
    const { container } = render(
      <GenericInstrument doc={doc} value={emptyGenericDoc()} />,
    );
    expect(container.textContent).not.toContain("{{");
    expect(container.textContent).not.toContain("}}");
  });

  it("shows Key Term prompts while unfilled and values once filled", () => {
    const empty = render(
      <GenericInstrument doc={doc} value={emptyGenericDoc()} />,
    );
    const emptyText = Array.from(
      empty.container.querySelectorAll(".ph.is-empty"),
    ).map((n) => n.textContent);
    expect(emptyText).toContain("the Provider");
    empty.unmount();

    const { container } = render(
      <GenericInstrument doc={doc} value={filled()} />,
    );
    const text = container.textContent ?? "";
    expect(text).toContain("Acme, Inc.");
    expect(text).toContain("Northwind LLC");
    // token resolves inside a clause too, not just the Key Terms list
    const acmeHits = Array.from(
      container.querySelectorAll(".ph.is-filled"),
    ).filter((n) => n.textContent === "Acme, Inc.").length;
    expect(acmeHits).toBeGreaterThanOrEqual(2);
  });

  it("numbers sub-clauses and marks section headers", () => {
    const { container } = render(
      <GenericInstrument doc={doc} value={emptyGenericDoc()} />,
    );
    const numbers = Array.from(container.querySelectorAll(".clause-n")).map(
      (n) => n.textContent,
    );
    expect(numbers).toContain("1.");
    expect(numbers).toContain("1.1.");
    expect(container.querySelectorAll(".clause.is-section").length).toBe(8);
  });
});
