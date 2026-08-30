import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type NdaData, createEmptyNda } from "@/lib/nda";
import { Instrument } from "./Instrument";

const filled: NdaData = {
  ...createEmptyNda(),
  purpose: "evaluating a potential partnership",
  effectiveDate: "2026-09-01",
  governingLaw: "Delaware",
  jurisdiction: "New Castle County, Delaware",
  party1: {
    company: "Acme, Inc.",
    signatory: "Dana Reyes",
    title: "CEO",
    noticeAddress: "legal@acme.com",
  },
  party2: {
    company: "Northwind LLC",
    signatory: "Sam Okafor",
    title: "Managing Partner",
    noticeAddress: "contracts@northwind.co",
  },
};

describe("Instrument", () => {
  it("renders the title, all 11 clauses and the CC BY 4.0 credit", () => {
    const { container } = render(<Instrument data={createEmptyNda()} />);
    expect(container.querySelector(".doc-title")).toHaveTextContent(
      "Mutual Non-Disclosure Agreement",
    );
    expect(container.querySelectorAll(".clause")).toHaveLength(11);
    expect(container.querySelector(".doc-foot")).toHaveTextContent("CC BY 4.0");
  });

  it("never leaks a raw {{token}} into the document (regression)", () => {
    const { container } = render(<Instrument data={createEmptyNda()} />);
    expect(container.textContent).not.toContain("{{");
    expect(container.textContent).not.toContain("}}");
  });

  it("shows prompts for unfilled values", () => {
    const { container } = render(<Instrument data={createEmptyNda()} />);
    const emptyText = Array.from(container.querySelectorAll(".ph.is-empty")).map(
      (n) => n.textContent,
    );
    expect(emptyText).toContain("the purpose");
    expect(emptyText).toContain("fill in state");
    expect(emptyText).toContain("city or county and state");
    expect(emptyText).toContain("print name");
  });

  it("fills the Cover Page and Standard Terms from the data", () => {
    const { container } = render(<Instrument data={filled} />);
    const text = container.textContent ?? "";

    expect(text).toContain("September 1, 2026");
    expect(text).toContain("Acme, Inc.");
    expect(text).toContain("Northwind LLC");
    expect(text).toContain("Dana Reyes");

    // purpose appears on the Cover Page and again inside the Standard Terms
    const purposeHits = container.querySelectorAll(".ph.is-filled");
    const purposeCount = Array.from(purposeHits).filter(
      (n) => n.textContent === "evaluating a potential partnership",
    ).length;
    expect(purposeCount).toBeGreaterThanOrEqual(2);

    // governing law shows up in clause 9
    expect(text).toContain("laws of the State of Delaware");
  });

  it("renders the MNDA term sentence for each mode", () => {
    const years = render(<Instrument data={createEmptyNda()} />);
    expect(years.container.textContent).toContain(
      "Expires 1 year from the Effective Date.",
    );
    years.unmount();

    const open = render(
      <Instrument data={{ ...createEmptyNda(), mndaTermMode: "open" }} />,
    );
    expect(open.container.textContent).toContain(
      "Continues until terminated in accordance with the terms of the MNDA.",
    );
  });
});
