import type { Clause } from "@/lib/standardTerms";
import { renderRichText } from "./RichText";

interface ClauseListProps {
  clauses: Clause[];
  values: Record<string, string>;
  /** `{ token: prompt }`; omit to use the MNDA defaults. */
  prompts?: Record<string, string>;
}

/**
 * Renders an array of Standard Terms clauses. A clause with a `number`
 * ("1", "3.2") shows it in place of the index and indents by dot-depth; a
 * clause with an empty `body` is a section header. `\n` inside a body is kept
 * as a line break by `.clause p { white-space: pre-line }`.
 */
export function ClauseList({ clauses, values, prompts }: ClauseListProps) {
  return (
    <>
      {clauses.map((clause, index) => {
        const number = clause.number ?? String(index + 1);
        const depth = clause.number ? clause.number.split(".").length - 1 : 0;
        const isSection = clause.body.trim() === "";
        return (
          <div
            className={`clause${isSection ? " is-section" : ""}`}
            key={number}
            style={depth ? { marginLeft: `${depth * 18}px` } : undefined}
          >
            <span className="clause-n">{number}.</span>
            <p>
              {clause.heading && (
                <strong>
                  {clause.heading}
                  {isSection ? "" : "."}
                </strong>
              )}
              {clause.heading && !isSection ? " " : null}
              {!isSection && renderRichText(clause.body, values, prompts)}
            </p>
          </div>
        );
      })}
    </>
  );
}
