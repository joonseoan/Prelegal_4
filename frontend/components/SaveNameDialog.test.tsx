import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SaveNameDialog } from "./SaveNameDialog";

describe("SaveNameDialog", () => {
  it("confirms with the edited name", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(
      <SaveNameDialog
        defaultName="Mutual NDA draft"
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );

    const input = screen.getByLabelText("Document name");
    expect(input).toHaveValue("Mutual NDA draft");
    await user.clear(input);
    await user.type(input, "Acme / Globex NDA");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onConfirm).toHaveBeenCalledWith("Acme / Globex NDA");
  });

  it("cannot confirm an empty name", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(
      <SaveNameDialog defaultName="X" onConfirm={onConfirm} onCancel={vi.fn()} />,
    );

    await user.clear(screen.getByLabelText("Document name"));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("cancels on the Cancel button and on Escape", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(
      <SaveNameDialog defaultName="X" onConfirm={vi.fn()} onCancel={onCancel} />,
    );

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalled();
  });
});
