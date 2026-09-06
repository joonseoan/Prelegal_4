import type { PartyData } from "@/lib/nda";
import { Blank } from "./Blank";

interface SignatureBlockProps {
  parties: readonly { label: string; party: PartyData }[];
  intro?: string;
}

const DEFAULT_INTRO =
  "By signing this Cover Page, each party agrees to enter into this agreement as of the Effective Date.";

const ROWS = [
  ["Name", "signatory", "print name"],
  ["Title", "title", "title"],
  ["Company", "company", "company"],
  ["Notice address", "noticeAddress", "email or postal address"],
] as const;

/** The "By signing..." line plus the two-party signature table. Prints. */
export function SignatureBlock({ parties, intro }: SignatureBlockProps) {
  return (
    <>
      <p className="sig-intro">{intro ?? DEFAULT_INTRO}</p>
      <table className="sig">
        <thead>
          <tr>
            <th aria-hidden="true" />
            {parties.map(({ label }) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="row-h">Signature</td>
            {parties.map(({ label }) => (
              <td key={label}>
                <span className="sig-blank-line" />
              </td>
            ))}
          </tr>
          {ROWS.map(([rowLabel, key, prompt]) => (
            <tr key={rowLabel}>
              <td className="row-h">{rowLabel}</td>
              {parties.map(({ label, party }) => (
                <td key={label}>
                  <Blank value={party[key]} prompt={prompt} />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td className="row-h">Date</td>
            {parties.map(({ label }) => (
              <td key={label}>
                <span className="sig-blank-line" />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </>
  );
}
