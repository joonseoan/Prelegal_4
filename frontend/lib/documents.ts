/**
 * Registry of the document types the drafter can generate.
 *
 * The Mutual NDA keeps its dedicated model (`lib/nda.ts`) and renderer
 * (`components/Instrument.tsx`); its entry here is metadata only. The other
 * entries carry a full **Key Terms** schema plus the Standard Terms clauses
 * transcribed verbatim from `templates/*.md` (© Common Paper, CC BY 4.0) with
 * two render-only conventions layered on:
 *   `**bold**`   -> a defined term, rendered <strong>
 *   `{{token}}`  -> a Key Terms value (camelCase; see each entry's keyTerms)
 *
 * A `<span class="coverpage_link|orderform_link|keyterms_link">X</span>` in the
 * source template becomes `{{x}}` here; a trailing possessive ("Provider's")
 * becomes `{{provider}}'s`.
 */

import { type PartyData, emptyParty } from "./nda";
import type { Clause } from "./standardTerms";
import { STANDARD_TERMS_ATTRIBUTION } from "./standardTerms";

export const DOC_IDS = [
  "mutual-nda",
  "ai-addendum",
  "design-partner",
  "sla",
] as const;

export type DocId = (typeof DOC_IDS)[number];

export function isDocId(value: string): value is DocId {
  return (DOC_IDS as readonly string[]).includes(value);
}

export interface KeyTermField {
  /** camelCase; used as `{{token}}` in the clauses and as the value key. */
  token: string;
  label: string;
  /** Shown inside the blank while the value is empty. */
  prompt: string;
  type: "text" | "textarea";
  hint?: string;
}

export interface DocumentType {
  id: DocId;
  /** Rendered as the document <h1>. */
  name: string;
  /** Short label for the AppBar chip. */
  chip: string;
  /** One line used in the type picker and for the assistant's matching. */
  blurb: string;
  /** Italic lede under the title on the Cover Page. */
  lede: string;
  keyTerms: KeyTermField[];
  clauses: Clause[];
  attribution: string;
}

/** `{ token: prompt }` for every Key Term, for `renderRichText`. */
export function promptsFor(doc: DocumentType): Record<string, string> {
  return Object.fromEntries(doc.keyTerms.map((f) => [f.token, f.prompt]));
}

/** Deal-specific state for every document type except the Mutual NDA. */
export interface GenericDoc {
  values: Record<string, string>;
  party1: PartyData;
  party2: PartyData;
}

export function emptyGenericDoc(): GenericDoc {
  return { values: {}, party1: emptyParty(), party2: emptyParty() };
}

// --------------------------------------------------------------------------- //
// AI Addendum -- templates/ai-addendum.md
// --------------------------------------------------------------------------- //
const AI_ADDENDUM: DocumentType = {
  id: "ai-addendum",
  name: "AI Addendum",
  chip: "AI Addendum · Common Paper Standard Terms v1.0",
  blurb:
    "Add-on terms for an existing agreement covering use of AI services: input and output ownership, model training, and responsibility for AI-generated content.",
  lede: "This AI Addendum supplements an existing agreement (the “Agreement”) between the parties to address use of AI Services. It consists of this Cover Page and the Common Paper AI Addendum Standard Terms Version 1.0, identical to those posted at commonpaper.com/standards/ai-addendum/1.0. Any modifications should be made on this Cover Page, which controls over conflicts with the Standard Terms.",
  keyTerms: [
    { token: "customer", label: "Customer", prompt: "the Customer", type: "text" },
    { token: "provider", label: "Provider", prompt: "the Provider", type: "text" },
    {
      token: "trainingData",
      label: "Training Data",
      prompt: "training data",
      type: "textarea",
      hint: "Data Provider may use to train models. Leave blank to prohibit training.",
    },
    {
      token: "trainingPurposes",
      label: "Training Purposes",
      prompt: "training purposes",
      type: "textarea",
    },
    {
      token: "trainingRestrictions",
      label: "Training Restrictions",
      prompt: "training restrictions",
      type: "textarea",
    },
    {
      token: "improvementRestrictions",
      label: "Improvement Restrictions",
      prompt: "improvement restrictions",
      type: "textarea",
    },
  ],
  clauses: [
    { number: "1", heading: "AI Services", body: "" },
    {
      number: "1.1",
      heading: "Using AI Services",
      body: "The AI Services are part of the Product and subject to the Agreement as supplemented by this AI Addendum. {{customer}} may use AI Services by providing Input. The AI Services may generate Output in response to Input. {{provider}} may copy, display, modify, distribute, and use Input to the extent necessary to provide the AI Services as contemplated by this AI Addendum. {{customer}} authorizes {{provider}} to process Input for all such purposes.",
    },
    {
      number: "1.2",
      heading: "Restrictions",
      body: "Without limiting the restrictions contained in the Agreement, {{customer}} will not (and will not allow anyone else to): (a) use the AI Services for decision-making in a regulated industry or capacity without proper human oversight and review in compliance with Applicable Laws and applicable professional ethics, guidelines, and rules; (b) use the AI Services to violate, misappropriate, or otherwise infringe the intellectual property or other proprietary rights of others; or (c) falsely state Output was created by a human.",
    },
    {
      number: "1.3",
      heading: "Model Training",
      body: "Unless the Cover Page identifies {{trainingData}} and {{trainingPurposes}}, {{provider}} may not use {{customer}}’s Inputs or Outputs to Train any Model. If the Cover Page permits Training, then subject to the {{trainingRestrictions}}, {{provider}} may copy, modify, distribute, and use {{trainingData}} for the {{trainingPurposes}}.",
    },
    {
      number: "1.4",
      heading: "Non-Training Improvement",
      body: "Subject to the {{improvementRestrictions}}, {{provider}} may use Input, Output, and {{trainingData}} to provide, maintain, develop, and improve the AI System, provided that such usage does not constitute Training except to the extent authorized for {{trainingPurposes}}.",
    },
    { number: "2", heading: "Intellectual Property and Privacy", body: "" },
    {
      number: "2.1",
      heading: "Ownership",
      body: "As between the parties, {{customer}} (a) retains all right, title, and interest in and to all Input, and (b) owns all Output. To the extent permitted by Applicable Laws, {{provider}} hereby assigns to {{customer}} all right, title, and interest—if any—in and to Output.",
    },
    {
      number: "2.2",
      heading: "Personal Data",
      body: "Nothing in this AI Addendum will reduce or limit {{provider}}’s obligations under Applicable Data Protection Laws regarding Personal Data that may be contained in Input.",
    },
    {
      number: "2.3",
      heading: "Rights to Input",
      body: "{{customer}} represents and warrants that it, all Users, and anyone submitting Input each have and will continue to have all rights necessary to submit Input to the AI Services.",
    },
    { number: "3", heading: "Disclaimers", body: "" },
    {
      number: "3.1",
      heading: "Nature of AI",
      body: "Due to the nature of artificial intelligence and machine learning, information generated by the AI Services may be incorrect or inaccurate. The AI Services are not human and are not a substitute for human oversight. Output generated by the AI Services may not be protectable as intellectual property.",
    },
    {
      number: "3.2",
      heading: "Similarity of Output",
      body: "Output may resemble or be duplicative of data, information, and materials created by the AI Services for others. {{provider}} does not provide any representation or warranty that Output (a) does not and will not incorporate or reflect the data, information, prompts, or materials of others, (b) will not violate, misappropriate, or otherwise infringe upon the intellectual property or other proprietary rights of another person or entity, or (c) will not be reproduced in the same or similar way to another user of the AI Services.",
    },
    { number: "4", heading: "Definitions", body: "" },
    {
      number: "4.1",
      heading: "",
      body: "**“AI Addendum Standard Terms”** means these Common Paper AI Addendum Standard Terms Version 1.0, which are posted at commonpaper.com/standards/ai-addendum/1.0.",
    },
    {
      number: "4.2",
      heading: "",
      body: "**“AI Services”** means the artificial intelligence or machine learning components of the Product, including the AI System and underlying Model(s).",
    },
    {
      number: "4.3",
      heading: "",
      body: "**“AI System”** means the artificial intelligence or machine learning application, program, and services layers of the AI Services, excluding the underlying Models.",
    },
    {
      number: "4.4",
      heading: "",
      body: "**“Input”** means the data, information, prompts, or materials submitted by or on behalf of {{customer}} or Users to the AI Services but excludes Feedback.",
    },
    {
      number: "4.5",
      heading: "",
      body: "**“Model”** means a large language, machine learning, or artificial intelligence model.",
    },
    {
      number: "4.6",
      heading: "",
      body: "**“Output”** means the data, information, or materials created by the AI Services in response to Input.",
    },
    {
      number: "4.7",
      heading: "",
      body: "**“Train”** or **“Training”** means the use of data, information, or materials to create or improve a Model.",
    },
  ],
  attribution:
    "Common Paper AI Addendum Standard Terms (Version 1.0). Standard Terms text © Common Paper, free to use and modify under CC BY 4.0.",
};

// --------------------------------------------------------------------------- //
// Design Partner Agreement -- templates/design-partner-agreement.md
// --------------------------------------------------------------------------- //
const DESIGN_PARTNER: DocumentType = {
  id: "design-partner",
  name: "Design Partner Agreement",
  chip: "Design Partner · Common Paper Standard Terms v1.0",
  blurb:
    "Early access to a pre-release product in exchange for structured feedback and participation in a design partner program, including IP ownership of feedback.",
  lede: "This Design Partner Agreement consists of this Cover Page and the Common Paper Design Partner Agreement Standard Terms, incorporated by reference. Any modifications should be made on this Cover Page, which controls over conflicts with the Standard Terms.",
  keyTerms: [
    { token: "provider", label: "Provider", prompt: "the Provider", type: "text" },
    { token: "partner", label: "Partner", prompt: "the Partner", type: "text" },
    {
      token: "product",
      label: "Product",
      prompt: "the product or services",
      type: "textarea",
      hint: "The product or services the Partner gets early access to.",
    },
    {
      token: "program",
      label: "Program",
      prompt: "the design partner program",
      type: "textarea",
    },
    {
      token: "effectiveDate",
      label: "Effective Date",
      prompt: "the Effective Date",
      type: "text",
    },
    {
      token: "term",
      label: "Term",
      prompt: "the Term",
      type: "text",
      hint: "How long the agreement runs.",
    },
    { token: "fees", label: "Fees", prompt: "the Fees, if any", type: "text" },
    {
      token: "governingLaw",
      label: "Governing Law",
      prompt: "the Governing Law",
      type: "text",
    },
    {
      token: "chosenCourts",
      label: "Chosen Courts",
      prompt: "the Chosen Courts",
      type: "text",
    },
    {
      token: "noticeAddress",
      label: "Notice Address",
      prompt: "the Notice Address",
      type: "textarea",
    },
  ],
  clauses: [
    { number: "1", heading: "Design Partner Overview", body: "" },
    {
      number: "1.1",
      heading: "Product Access",
      body: "{{partner}} would like to be one of the first users of the Product. During the {{term}}, {{partner}} will have early access to the Product for its internal business purposes and to give Feedback to {{provider}} and participate in the {{program}}, so long as {{partner}} complies with the terms of this Agreement.",
    },
    {
      number: "1.2",
      heading: "Program and Feedback",
      body: "The purpose of the {{program}} is for {{provider}} to develop, build, and improve the Product for general use by all of {{provider}}’s customers or users. {{partner}} will give Feedback to {{provider}} on a mutually agreed schedule and will participate in the {{program}}.",
    },
    {
      number: "1.3",
      heading: "Product Improvement",
      body: "{{provider}} will develop and improve the Product and may use all Feedback and insight about the Product from the {{program}} freely without any restriction or obligation. {{partner}} will not give any Feedback that {{provider}} cannot use in this manner or for the purpose.",
    },
    { number: "2", heading: "Fees and Costs", body: "" },
    {
      number: "2.1",
      heading: "",
      body: "{{partner}} will pay {{provider}} the {{fees}}, if any.",
    },
    { number: "3", heading: "Term & Termination", body: "" },
    {
      number: "3.1",
      heading: "Agreement Term",
      body: "This Agreement will start on the {{effectiveDate}} and continue for the {{term}}. {{provider}} and {{partner}} may mutually agree to extend the {{term}}, including by email communication.",
    },
    {
      number: "3.2",
      heading: "Termination",
      body: "Either party may terminate this Agreement for any or no reason. To terminate this Agreement, the terminating party must notify the other party about termination by giving the other party 30 days advance notice.",
    },
    {
      number: "3.3",
      heading: "Effect of Termination",
      body: "Upon expiration or termination of the Agreement:\na. {{partner}} will no longer have any right to access or use the Product. {{partner}} will no longer be required to provide Feedback or participate in the {{program}} under the Agreement.\nb. Each Recipient will return or destroy Discloser’s Confidential Information in its possession or control.",
    },
    {
      number: "3.4",
      heading: "Survival",
      body: "a. The following sections will survive expiration or termination of the Agreement: Section 1.3 (Product Improvement), Section 3.3 (Effect of Termination), Section 3.4 (Survival), Section 4 (Disclaimer of Warranties), Section 5 (Confidentiality), Section 6 (Intellectual Property), Section 7 (General Terms), Section 8 (Definitions), and the portions of a Cover Page referenced by these sections.\nb. Each Recipient may retain Discloser’s Confidential Information in accordance with its standard backup or record retention policies maintained in the ordinary course of business or as required by Applicable Laws, in which case Section 5 (Confidentiality) will continue to apply to retained Confidential Information.",
    },
    { number: "4", heading: "Disclaimer of Warranties", body: "" },
    {
      number: "4.1",
      heading: "",
      body: "{{provider}} and {{partner}} each disclaim all warranties, whether express or implied, including the implied warranties of merchantability, fitness for a particular purpose, title, and non-infringement. These disclaimers apply to the maximum extent permitted by Applicable Laws.",
    },
    { number: "5", heading: "Confidentiality", body: "" },
    {
      number: "5.1",
      heading: "Non-Use and Non-Disclosure",
      body: "Unless otherwise authorized in the Agreement, Recipient will (a) only use Discloser’s Confidential Information to fulfill its obligations or exercise its rights under this Agreement; and (b) not disclose Discloser’s Confidential Information to anyone else. In addition, Recipient will protect Discloser’s Confidential Information using at least the same protections Recipient uses for its own similar information but no less than a reasonable standard of care.",
    },
    {
      number: "5.2",
      heading: "Exclusions",
      body: "Confidential Information does not include information that (a) Recipient knew without any obligation of confidentiality before disclosure by Discloser; (b) is or becomes publicly known and generally available through no fault of Recipient; (c) Recipient receives under no obligation of confidentiality from someone else who is authorized to make the disclosure; or (d) Recipient independently developed without use of or reference to Discloser’s Confidential Information. In addition, Feedback does not constitute {{partner}}’s Confidential Information and {{provider}} may use {{partner}}’s Confidential Information to provide the Product.",
    },
    {
      number: "5.3",
      heading: "Required Disclosures",
      body: "Recipient may disclose Discloser’s Confidential Information to the extent required by Applicable Laws if, unless prohibited by Applicable Laws, Recipient provides the Discloser reasonable advance notice of the required disclosure and reasonably cooperates, at the Discloser’s expense, with the Discloser’s efforts to obtain confidential treatment for the Confidential Information.",
    },
    {
      number: "5.4",
      heading: "Permitted Disclosures",
      body: "Recipient may disclose Discloser’s Confidential Information to Users, employees, advisors, contractors, and representatives who each have a need to know the Confidential Information, but only if the person or entity is bound by confidentiality obligations at least as protective as those in this Section 5 and Recipient remains responsible for everyone’s compliance with the terms of this Section 5.",
    },
    { number: "6", heading: "Intellectual Property", body: "" },
    {
      number: "6.1",
      heading: "Reservation of Rights",
      body: "Except for the limited license to access the Product in Section 1.1 (Product Access), {{provider}} retains all right, title, and interest in and to the Product, including any aspects, features, or functionality created in response to Feedback or {{partner}}’s participation in the {{program}}, whether developed before or after the {{effectiveDate}}. Each Discloser retains all right, title, and interest in and to its Confidential Information.",
    },
    {
      number: "6.2",
      heading: "Ownership",
      body: "{{provider}} owns all Feedback. {{partner}} hereby assigns to {{provider}} all its right, title, and interest in and to Feedback and will reasonably cooperate with Provider as needed to establish, prove, or defend {{provider}}’s ownership of Feedback.",
    },
    { number: "7", heading: "General Terms", body: "" },
    {
      number: "7.1",
      heading: "Entire Agreement",
      body: "This Agreement is the only agreement between the parties about its subject and this Agreement supersedes all prior or contemporaneous statements (whether in writing or not) about its subject.",
    },
    {
      number: "7.2",
      heading: "Modifications, Severability, and Waiver",
      body: "Any waiver, modification, or change to the Agreement must be in writing and signed or electronically accepted by each party. If any term of this Agreement is determined to be invalid or unenforceable by a relevant court or governing body, the remaining terms of this Agreement will remain in full force and effect. The failure of a party to enforce a term or to exercise an option or right in this Agreement will not constitute a waiver by that party of the term, option, or right.",
    },
    {
      number: "7.3",
      heading: "Governing Law and Chosen Courts",
      body: "The {{governingLaw}} will govern all interpretations and disputes about this Agreement, without regard to its conflict of laws provisions. The parties will bring any legal suit, action, or proceeding about this Agreement in the {{chosenCourts}} and each party irrevocably submits to the exclusive jurisdiction of the {{chosenCourts}}.",
    },
    {
      number: "7.4",
      heading: "Injunctive Relief",
      body: "Despite Section 7.3 (Governing Law and Chosen Courts), a breach of Section 5 (Confidentiality) or the violation of a party’s intellectual property rights may cause irreparable harm for which monetary damages cannot adequately compensate. As a result, upon the actual or threatened breach of Section 5 (Confidentiality) or violation of a party’s intellectual property rights, the non-breaching or non-violating party may seek appropriate equitable relief, including an injunction, in any court of competent jurisdiction without the need to post a bond and without limiting its other rights or remedies.",
    },
    {
      number: "7.5",
      heading: "Restrictions",
      body: "Except as expressly permitted by this Agreement, {{partner}} will not (and will not allow anyone else to): (a) reverse engineer, decompile, or attempt to discover any source code or underlying ideas or algorithms of the Product (except to the extent Applicable Laws prohibit this restriction); (b) provide, sell, transfer, sublicense, lend, distribute, rent, or otherwise allow others to access or use the Product; (c) remove any proprietary notices or labels; (d) copy, modify, or create derivative works of the Product; (e) conduct security or vulnerability tests on, interfere with the operation of, cause performance degradation of, or circumvent access restrictions of the Product; (f) access accounts, information, data, or portions of the Product to which {{partner}} does not have explicit authorization; (g) use the Product to develop a competing service or product; (h) use the Product with activity prohibited by Applicable Laws; (i) use the Product to obtain unauthorized access to anyone else’s networks or equipment; or (j) upload, submit, or otherwise make available to the Product any information or content to which {{partner}} does not have the proper rights.",
    },
    {
      number: "7.6",
      heading: "Non-Exhaustive Remedies",
      body: "Except where the Agreement provides for an exclusive remedy, seeking or exercising a remedy does not limit the other rights or remedies available to a party.",
    },
    {
      number: "7.7",
      heading: "Assignment",
      body: "Neither party may assign any rights or obligations under this Agreement without the prior written consent of the other party. However, either party may assign this Agreement upon notice if the assigning party undergoes a merger, change of control, reorganization, or sale of all or substantially all its equity, business, or assets to which this Agreement relates. Any attempted but non-permitted assignment is void. This Agreement will be binding upon and inure to the benefit of the parties and their permitted successors and assigns.",
    },
    {
      number: "7.8",
      heading: "Notices",
      body: "Any notice, request, or approval about the Agreement must be in writing and sent to the {{noticeAddress}}. Notices will be deemed given (a) upon confirmed delivery if by email, registered or certified mail, or personal delivery; or (b) two days after mailing if by overnight commercial delivery.",
    },
    {
      number: "7.9",
      heading: "Independent Contractors",
      body: "The parties are independent contractors, not agents, partners, or joint venturers. Neither party is authorized to bind the other to any liability or obligation.",
    },
    {
      number: "7.10",
      heading: "No Third-Party Beneficiary",
      body: "There are no third-party beneficiaries of this Agreement.",
    },
    {
      number: "7.11",
      heading: "Titles and Interpretation",
      body: "Section titles are for convenience and reference only. All uses of “including” and similar phrases are non-exhaustive and without limitation. The United Nations Convention for the International Sale of Goods and the Uniform Computer Information Transaction Act do not apply to this Agreement.",
    },
    {
      number: "7.12",
      heading: "Signature",
      body: "This Agreement may be signed in counterparts, including by electronic copies or acceptance mechanism. Each copy will be deemed an original and all copies, when taken together, will be the same agreement.",
    },
    { number: "8", heading: "Definitions", body: "" },
    {
      number: "8.1",
      heading: "",
      body: "**“Agreement”** means these Standard Terms, the Cover Page between {{provider}} and {{partner}}, and the policies and documents referenced in or attached to the Cover Page.",
    },
    {
      number: "8.2",
      heading: "",
      body: "**“Applicable Laws”** means the laws, rules, regulations, court orders, and other binding requirements of a relevant government authority that apply to or govern {{provider}} or {{partner}}.",
    },
    {
      number: "8.3",
      heading: "",
      body: "**“Confidential Information”** means information in any form disclosed by or on behalf of a Discloser, including before the {{effectiveDate}}, to a Recipient in connection with this Agreement that (a) the Discloser identifies as “confidential”, “proprietary”, or the like; or (b) should be reasonably understood as confidential or proprietary due to its nature and the circumstances of its disclosure. Confidential Information includes the existence of this Agreement and the information on each Cover Page. {{provider}}’s Confidential Information includes non-public information about the Product.",
    },
    {
      number: "8.4",
      heading: "",
      body: "**“Cover Page”** means a document that is signed or electronically accepted by the parties that incorporates these Standard Terms and identifies {{provider}} and {{partner}}.",
    },
    {
      number: "8.5",
      heading: "",
      body: "**“Discloser”** means a party to this Agreement when the party is providing or disclosing Confidential Information to the other party.",
    },
    {
      number: "8.6",
      heading: "",
      body: "**“Feedback”** means suggestions, feedback, or comments about the Product or related offerings.",
    },
    {
      number: "8.7",
      heading: "",
      body: "**“Product”** means the product or services described in the Cover Page.",
    },
    {
      number: "8.8",
      heading: "",
      body: "**“Recipient”** means a party to this Agreement when the party receives Confidential Information from the other party.",
    },
  ],
  attribution:
    "Common Paper Design Partner Agreement Standard Terms. Standard Terms text © Common Paper, free to use and modify under CC BY 4.0.",
};

// --------------------------------------------------------------------------- //
// Service Level Agreement -- templates/service-level-agreement.md
// --------------------------------------------------------------------------- //
const SLA: DocumentType = {
  id: "sla",
  name: "Service Level Agreement",
  chip: "SLA · Common Paper Standard Terms v2.0",
  blurb:
    "Uptime and support response-time targets, service credit calculations, and termination rights that attach to a Cloud Service Agreement Order Form.",
  lede: "This Service Level Agreement attaches to a Cloud Service Agreement Order Form. It consists of this Cover Page and the Common Paper SLA Standard Terms Version 2.0, identical to those posted at commonpaper.com/standards/service-level-agreement/2.0. Any modifications should be made on this Cover Page, which controls over conflicts with the Standard Terms.",
  keyTerms: [
    { token: "provider", label: "Provider", prompt: "the Provider", type: "text" },
    { token: "customer", label: "Customer", prompt: "the Customer", type: "text" },
    {
      token: "targetUptime",
      label: "Target Uptime",
      prompt: "the Target Uptime",
      type: "text",
      hint: "e.g. 99.9% per calendar month.",
    },
    {
      token: "targetResponseTime",
      label: "Target Response Time",
      prompt: "the Target Response Time",
      type: "text",
      hint: "e.g. one business day.",
    },
    {
      token: "supportChannel",
      label: "Support Channel",
      prompt: "the Support Channel",
      type: "text",
      hint: "Where support requests are sent.",
    },
    {
      token: "subscriptionPeriod",
      label: "Subscription Period",
      prompt: "the Subscription Period",
      type: "text",
    },
    {
      token: "uptimeCredit",
      label: "Uptime Credit",
      prompt: "the Uptime Credit",
      type: "textarea",
      hint: "How the credit is calculated.",
    },
    {
      token: "responseTimeCredit",
      label: "Response Time Credit",
      prompt: "the Response Time Credit",
      type: "textarea",
    },
    {
      token: "scheduledDowntime",
      label: "Scheduled Downtime",
      prompt: "Scheduled Downtime",
      type: "textarea",
    },
  ],
  clauses: [
    { number: "1", heading: "Uptime", body: "" },
    {
      number: "1.1",
      heading: "Target Uptime",
      body: "If there is a {{targetUptime}}, {{provider}} will use commercially reasonable efforts to make the Cloud Service available for at least the {{targetUptime}} as calculated each calendar month.",
    },
    {
      number: "1.2",
      heading: "Calculating Uptime",
      body: "{{provider}} and {{customer}} agree to calculate availability of the Cloud Service as the total number of Available Minutes minus the number of Downtime Minutes, divided by the total number of Available Minutes, measured in a calendar month. If the {{subscriptionPeriod}} includes a partial month, the numerator and denominator will only include the days that are part of the {{subscriptionPeriod}} for that month.",
    },
    { number: "2", heading: "Response Time", body: "" },
    {
      number: "2.1",
      heading: "Target Response Time",
      body: "If there is a {{targetResponseTime}}, {{provider}} will use commercially reasonable efforts to respond to support requests sent to the {{supportChannel}} within the {{targetResponseTime}}.",
    },
    {
      number: "2.2",
      heading: "Calculating Response Time",
      body: "{{provider}} and {{customer}} agree to calculate {{provider}}’s response time as the total time between when {{customer}} submits a support request to the {{supportChannel}} and when {{provider}} or {{provider}}’s support representative specifically acknowledges the request. An automated response is not a specific acknowledgement for purposes of this SLA.",
    },
    { number: "3", heading: "Remedies", body: "" },
    {
      number: "3.1",
      heading: "Service Credit",
      body: "If there is a {{targetUptime}} and Cloud Service availability falls below the {{targetUptime}}, {{customer}} is eligible to receive an {{uptimeCredit}}. If there is a {{targetResponseTime}} and neither {{provider}} nor {{provider}}’s support representative acknowledge a support request submitted to the {{supportChannel}} within the {{targetResponseTime}}, {{customer}} is eligible to receive a {{responseTimeCredit}}. Service Credits only apply towards future Cloud Service Fees owed by {{customer}} to {{provider}}.",
    },
    {
      number: "3.2",
      heading: "Requesting A Service Credit",
      body: "To receive a Service Credit, {{customer}} must notify {{provider}} within 7 days of the end of the month in which {{customer}} believes the Service Credit was earned, otherwise Service Credit eligibility will expire for that month.\na. For {{uptimeCredit}}, {{customer}} must include information about when it was unable to access the Cloud Service. {{customer}} may be required to provide additional details about its attempts to access the Cloud Service. If {{provider}} can verify Cloud Service unavailability in its internal monitoring systems and the disruption does not qualify as Excluded Minutes or {{scheduledDowntime}}, {{provider}} will calculate and issue the applicable {{uptimeCredit}} on {{customer}}’s account to apply towards a future invoice.\nb. For {{responseTimeCredit}}, {{customer}} must include information about when and how {{customer}} contacted {{provider}}. {{customer}} may be required to provide additional details about the related incident and its attempts to receive support. If {{provider}} can verify neither {{provider}} nor {{provider}}’s support representative responded to {{customer}}’s support request within the {{targetResponseTime}}, {{provider}} will calculate and issue the applicable {{responseTimeCredit}} on {{customer}}’s account to apply towards a future invoice.",
    },
    {
      number: "3.3",
      heading: "Service Credit Limitations",
      body: "Service Credits may not be exchanged for, or converted to, monetary amounts. Service Credits do not earn interest. Service Credits will not accumulate within a single {{subscriptionPeriod}} in an amount more than 8% of Cloud Service Fees for that {{subscriptionPeriod}}. Service Credits expire when the applicable Order Form ends.",
    },
    {
      number: "3.4",
      heading: "Termination",
      body: "If the Cloud Service does not meet the {{targetUptime}} for two (2) out of any three (3) consecutive months and {{customer}} notified {{provider}} of the failures within 7 days of the end of each impacted month, {{customer}} may immediately terminate the affected Order Form by giving written notice to {{provider}}. If {{customer}} terminates an Order Form under this section, {{provider}} will pay to {{customer}} a prorated refund of prepaid fees for the remainder of the {{subscriptionPeriod}}.",
    },
    {
      number: "3.5",
      heading: "Exclusive Remedy",
      body: "This SLA describes {{customer}}’s exclusive remedy and {{provider}}’s entire liability for any failure of the Cloud Service to meet the {{targetUptime}} and for any inability to meet the {{targetResponseTime}}.",
    },
    { number: "4", heading: "Definitions", body: "" },
    {
      number: "4.1",
      heading: "",
      body: "**“Available Minutes”** means the total number of minutes in a calendar month, minus Excluded Minutes and {{scheduledDowntime}}.",
    },
    {
      number: "4.2",
      heading: "",
      body: "**“Downtime Minutes”** means the total number of minutes in a calendar month when the Cloud Service is not available to {{customer}}, as confirmed by {{provider}}’s internal monitoring systems, minus Excluded Minutes and {{scheduledDowntime}}.",
    },
    {
      number: "4.3",
      heading: "",
      body: "**“Excluded Minutes”** means when the Cloud Service is not available because of (a) a Force Majeure Event; (b) general Internet connectivity issues; (c) equipment or software made available by anyone other than {{provider}} and that is not within {{provider}}’s reasonable control; or (d) {{customer}}’s use of the Cloud Service in a manner not authorized by the Agreement.",
    },
    {
      number: "4.4",
      heading: "",
      body: "**“Service Credit”** means the accrued {{uptimeCredit}} plus the accrued {{responseTimeCredit}}.",
    },
    {
      number: "4.5",
      heading: "",
      body: "**“SLA”** means these SLA Standard Terms as incorporated into the applicable Order Form.",
    },
    {
      number: "4.6",
      heading: "",
      body: "**“SLA Standard Terms”** means these Common Paper Service Level Agreement Standard Terms Version 2.0, which are posted at commonpaper.com/standards/service-level-agreement/2.0.",
    },
  ],
  attribution:
    "Common Paper Service Level Agreement Standard Terms (Version 2.0). Standard Terms text © Common Paper, free to use and modify under CC BY 4.0.",
};

// --------------------------------------------------------------------------- //
// Mutual NDA -- metadata only; renders via lib/nda.ts + components/Instrument.tsx
// --------------------------------------------------------------------------- //
const MUTUAL_NDA: DocumentType = {
  id: "mutual-nda",
  name: "Mutual Non-Disclosure Agreement",
  chip: "Mutual NDA · Common Paper Standard Terms v1.0",
  blurb:
    "Reciprocal confidentiality for two parties that need to share information while evaluating a potential business relationship.",
  lede: "",
  keyTerms: [],
  clauses: [],
  attribution: STANDARD_TERMS_ATTRIBUTION,
};

export const DOCUMENTS: Record<DocId, DocumentType> = {
  "mutual-nda": MUTUAL_NDA,
  "ai-addendum": AI_ADDENDUM,
  "design-partner": DESIGN_PARTNER,
  sla: SLA,
};

export const DOCUMENT_LIST: DocumentType[] = DOC_IDS.map((id) => DOCUMENTS[id]);
