import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createEmptyNda } from "@/lib/nda";
import { DraftingForm } from "./DraftingForm";

describe("DraftingForm", () => {
  it("renders the six numbered Cover Page fields", () => {
    render(<DraftingForm data={createEmptyNda()} onChange={() => {}} />);
    for (const idx of ["01", "02", "03", "04", "05", "06"]) {
      expect(screen.getByText(idx)).toBeInTheDocument();
    }
  });

  it("reports Purpose edits through onChange", () => {
    const onChange = vi.fn();
    render(<DraftingForm data={createEmptyNda()} onChange={onChange} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Purpose" }), {
      target: { value: "evaluating a deal" },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toMatchObject({ purpose: "evaluating a deal" });
  });

  it("switches the MNDA term mode when the second radio is chosen", () => {
    const onChange = vi.fn();
    render(<DraftingForm data={createEmptyNda()} onChange={onChange} />);

    fireEvent.click(
      screen.getByRole("radio", {
        name: "Continues until terminated in accordance with the MNDA",
      }),
    );

    expect(onChange.mock.calls[0][0]).toMatchObject({ mndaTermMode: "open" });
  });

  it("reports the MNDA term year count as a number", () => {
    const onChange = vi.fn();
    render(<DraftingForm data={createEmptyNda()} onChange={onChange} />);

    fireEvent.change(
      screen.getByLabelText("Number of years the NDA stays in force"),
      { target: { value: "3" } },
    );

    expect(onChange.mock.calls[0][0]).toMatchObject({ mndaTermYears: 3 });
  });

  it("reports governing law and jurisdiction edits", () => {
    const onChange = vi.fn();
    render(<DraftingForm data={createEmptyNda()} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText("Governing law (state)"), {
      target: { value: "Delaware" },
    });
    fireEvent.change(screen.getByLabelText("Jurisdiction (courts located in…)"), {
      target: { value: "New Castle County, Delaware" },
    });

    expect(onChange.mock.calls[0][0]).toMatchObject({ governingLaw: "Delaware" });
    expect(onChange.mock.calls[1][0]).toMatchObject({
      jurisdiction: "New Castle County, Delaware",
    });
  });

  it("switches the confidentiality period to perpetuity", () => {
    const onChange = vi.fn();
    render(<DraftingForm data={createEmptyNda()} onChange={onChange} />);

    fireEvent.click(screen.getByRole("radio", { name: "In perpetuity" }));

    expect(onChange.mock.calls[0][0]).toMatchObject({ confTermMode: "perpetuity" });
  });

  it("reports a party field edit under the right party", () => {
    const onChange = vi.fn();
    render(<DraftingForm data={createEmptyNda()} onChange={onChange} />);

    const [party1Company] = screen.getAllByLabelText("Company");
    fireEvent.change(party1Company, { target: { value: "Acme, Inc." } });

    expect(onChange.mock.calls[0][0].party1).toMatchObject({ company: "Acme, Inc." });
    expect(onChange.mock.calls[0][0].party2.company).toBe("");
  });
});
