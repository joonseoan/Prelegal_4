import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DOCUMENTS, emptyGenericDoc } from "@/lib/documents";
import { GenericForm } from "./GenericForm";

const doc = DOCUMENTS["sla"];

describe("GenericForm", () => {
  it("renders one field per Key Term plus the parties", () => {
    render(
      <GenericForm doc={doc} value={emptyGenericDoc()} onChange={() => {}} />,
    );
    for (const field of doc.keyTerms) {
      expect(screen.getByLabelText(field.label)).toBeInTheDocument();
    }
    expect(screen.getAllByText(/Party [12]/)).toHaveLength(2);
  });

  it("reports a Key Term edit through onChange", () => {
    const onChange = vi.fn();
    render(
      <GenericForm doc={doc} value={emptyGenericDoc()} onChange={onChange} />,
    );

    fireEvent.change(screen.getByLabelText("Target Uptime"), {
      target: { value: "99.9%" },
    });

    expect(onChange.mock.calls[0][0].values).toMatchObject({
      targetUptime: "99.9%",
    });
  });

  it("reports a party edit under the right party", () => {
    const onChange = vi.fn();
    render(
      <GenericForm doc={doc} value={emptyGenericDoc()} onChange={onChange} />,
    );

    const [party1Company] = screen.getAllByLabelText("Company");
    fireEvent.change(party1Company, { target: { value: "Acme, Inc." } });

    expect(onChange.mock.calls[0][0].party1).toMatchObject({
      company: "Acme, Inc.",
    });
  });

  it("focuses the first field when autoFocus is set", () => {
    render(
      <GenericForm
        doc={doc}
        value={emptyGenericDoc()}
        onChange={() => {}}
        autoFocus
      />,
    );
    expect(screen.getByLabelText(doc.keyTerms[0].label)).toHaveFocus();
  });
});
