import {
  coverPageConfTerm,
  coverPageMndaTerm,
  formatEffectiveDate,
  standardTermsValues,
  type NdaData,
} from "@/lib/nda";
import {
  STANDARD_TERMS,
  STANDARD_TERMS_ATTRIBUTION,
} from "@/lib/standardTerms";
import { Blank } from "./Blank";
import { renderRichText } from "./RichText";

interface InstrumentProps {
  data: NdaData;
}

/** The rendered agreement: filled Cover Page + verbatim Standard Terms. Prints. */
export function Instrument({ data }: InstrumentProps) {
  const values = standardTermsValues(data);
  const parties = [
    { label: "Party 1", party: data.party1 },
    { label: "Party 2", party: data.party2 },
  ] as const;

  return (
    <article className="sheet">
      <p className="doc-kicker">Cover Page</p>
      <h1 className="doc-title anim-settle">Mutual Non-Disclosure Agreement</h1>
      <div className="title-rule anim-settle" />

      <p className="doc-lede">
        This Mutual Non-Disclosure Agreement (the &ldquo;MNDA&rdquo;) consists of:
        (1) this Cover Page and (2) the Common Paper Mutual NDA Standard Terms
        Version 1.0, identical to those posted at
        commonpaper.com/standards/mutual-nda/1.0. Any modifications of the
        Standard Terms should be made on this Cover Page, which controls over
        conflicts with the Standard Terms.
      </p>

      <section className="cp-section">
        <p className="cp-h">Purpose</p>
        <p className="cp-body">
          The Confidential Information may be used for{" "}
          <Blank value={values.purpose} prompt="the purpose" />.
        </p>
      </section>

      <section className="cp-section">
        <p className="cp-h">Effective Date</p>
        <p className="cp-body">
          <Blank
            value={formatEffectiveDate(data.effectiveDate)}
            prompt="today’s date"
          />
        </p>
      </section>

      <section className="cp-section">
        <p className="cp-h">MNDA Term</p>
        <p className="cp-body">{coverPageMndaTerm(data)}</p>
      </section>

      <section className="cp-section">
        <p className="cp-h">Term of Confidentiality</p>
        <p className="cp-body">{coverPageConfTerm(data)}</p>
      </section>

      <section className="cp-section">
        <p className="cp-h">Governing Law &amp; Jurisdiction</p>
        <p className="cp-body">
          Governing Law: <Blank value={values.law} prompt="fill in state" />
        </p>
        <p className="cp-body">
          Jurisdiction: courts located in{" "}
          <Blank value={values.juris} prompt="city or county and state" />
        </p>
      </section>

      <section className="cp-section">
        <p className="cp-h">MNDA Modifications</p>
        <p className="cp-body">None.</p>
      </section>

      <p className="sig-intro">
        By signing this Cover Page, each party agrees to enter into this MNDA as
        of the Effective Date.
      </p>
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
          {(
            [
              ["Name", "signatory", "print name"],
              ["Title", "title", "title"],
              ["Company", "company", "company"],
              ["Notice address", "noticeAddress", "email or postal address"],
            ] as const
          ).map(([rowLabel, key, prompt]) => (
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

      <p className="section-label">Standard Terms</p>
      {STANDARD_TERMS.map((clause, index) => (
        <div className="clause" key={clause.heading}>
          <span className="clause-n">{index + 1}.</span>
          <p>
            <strong>{clause.heading}.</strong>{" "}
            {renderRichText(clause.body, values)}
          </p>
        </div>
      ))}

      <p className="doc-foot">{STANDARD_TERMS_ATTRIBUTION}</p>
    </article>
  );
}
