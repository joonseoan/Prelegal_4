import { type DocumentType, type GenericDoc, promptsFor } from "@/lib/documents";
import { Blank } from "./Blank";
import { ClauseList } from "./ClauseList";
import { DraftDisclaimer } from "./DraftDisclaimer";
import { SignatureBlock } from "./SignatureBlock";

interface GenericInstrumentProps {
  doc: DocumentType;
  value: GenericDoc;
}

/** Cover Page (Key Terms) + verbatim Standard Terms for every non-NDA type. */
export function GenericInstrument({ doc, value }: GenericInstrumentProps) {
  const prompts = promptsFor(doc);
  const parties = [
    { label: "Party 1", party: value.party1 },
    { label: "Party 2", party: value.party2 },
  ] as const;

  return (
    <article className="sheet">
      <DraftDisclaimer />
      <p className="doc-kicker">Cover Page</p>
      <h1 className="doc-title anim-settle">{doc.name}</h1>
      <div className="title-rule anim-settle" />

      {doc.lede && <p className="doc-lede">{doc.lede}</p>}

      <section className="cp-section">
        <p className="cp-h">Key Terms</p>
        {doc.keyTerms.map((field) => (
          <p className="cp-body" key={field.token}>
            {field.label}:{" "}
            <Blank
              value={value.values[field.token] ?? ""}
              prompt={field.prompt}
            />
          </p>
        ))}
      </section>

      <SignatureBlock parties={parties} />

      <p className="section-label">Standard Terms</p>
      <ClauseList clauses={doc.clauses} values={value.values} prompts={prompts} />

      <p className="doc-foot">{doc.attribution}</p>
    </article>
  );
}
