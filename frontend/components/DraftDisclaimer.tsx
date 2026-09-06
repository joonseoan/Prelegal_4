/** Sits at the top of every rendered document, on screen and in the print. */
export function DraftDisclaimer() {
  return (
    <p className="draft-banner" role="note">
      <b>Draft — subject to legal review.</b>&nbsp;Generated from a Common Paper
      template, not legal advice. Have a lawyer review it before anyone signs.
    </p>
  );
}
