import { Fragment, type ReactNode } from "react";

import { TOKEN_PROMPT, type StandardTermsToken } from "@/lib/nda";
import { Blank } from "./Blank";

/** Matches a `{{token}}` or a `**bold**` run, keeping it as its own segment.
 *  Token names are camelCase (e.g. `mndaTerm`), so both cases must be allowed. */
const SEGMENT = /(\{\{[a-zA-Z]+\}\}|\*\*[^*]+\*\*)/g;

/**
 * Render clause text that carries `{{token}}` variables and `**bold**` defined
 * terms into React nodes. Tokens become <Blank>; bold runs become <strong>.
 *
 * `values` supplies the resolved text per token; `prompts` supplies the text
 * shown while a value is empty (defaults to the MNDA `TOKEN_PROMPT` map, so the
 * NDA renderer can keep calling this with two arguments).
 */
export function renderRichText(
  text: string,
  values: Record<string, string>,
  prompts: Record<string, string> = TOKEN_PROMPT,
): ReactNode[] {
  return text.split(SEGMENT).map((segment, index) => {
    if (!segment) return null;

    const token = /^\{\{([a-zA-Z]+)\}\}$/.exec(segment);
    if (token) {
      const key = token[1] as StandardTermsToken;
      return (
        <Blank
          key={index}
          value={values[key] ?? ""}
          prompt={prompts[key] ?? key}
        />
      );
    }

    const bold = /^\*\*([^*]+)\*\*$/.exec(segment);
    if (bold) return <strong key={index}>{bold[1]}</strong>;

    return <Fragment key={index}>{segment}</Fragment>;
  });
}
