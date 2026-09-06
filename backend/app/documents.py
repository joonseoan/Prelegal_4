"""Catalog of document types the drafter knows about.

Mirrors `frontend/lib/documents.ts` (the four supported types and their Key Term
tokens) plus the Common Paper templates we do NOT model yet, so `/ai/chat` can
recognise an unsupported request and offer the closest supported document.

Add a Key Term in one place -> add it in both, like `NdaModel` <-> `NdaData`.
"""

SUPPORTED: dict[str, dict] = {
    "mutual-nda": {
        "name": "Mutual Non-Disclosure Agreement",
        "blurb": "Reciprocal confidentiality for two parties exploring a business relationship.",
        # The NDA keeps its typed `nda` object; these are its fields for reference.
        "key_terms": {
            "purpose": "how the shared Confidential Information may be used",
            "effectiveDate": "date the NDA starts (yyyy-mm-dd)",
            "governingLaw": "governing law state",
            "jurisdiction": "courts location",
        },
    },
    "ai-addendum": {
        "name": "AI Addendum",
        "blurb": "Add-on terms for an existing agreement covering use of AI services.",
        "key_terms": {
            "customer": "the Customer's legal name",
            "provider": "the Provider's legal name",
            "trainingData": "data the Provider may use to train models; empty means training is prohibited",
            "trainingPurposes": "the purposes training data may be used for",
            "trainingRestrictions": "restrictions that apply to training",
            "improvementRestrictions": "restrictions that apply to non-training improvement",
        },
    },
    "design-partner": {
        "name": "Design Partner Agreement",
        "blurb": "Early access to a pre-release product in exchange for structured feedback.",
        "key_terms": {
            "provider": "the Provider's legal name",
            "partner": "the Partner's legal name",
            "product": "the product or services the Partner gets early access to",
            "program": "the design partner program",
            "effectiveDate": "date the agreement starts",
            "term": "how long the agreement runs",
            "fees": "fees the Partner pays, if any",
            "governingLaw": "the governing law",
            "chosenCourts": "the chosen courts",
            "noticeAddress": "where notices are sent",
        },
    },
    "sla": {
        "name": "Service Level Agreement",
        "blurb": "Uptime and support response targets that attach to a Cloud Service Order Form.",
        "key_terms": {
            "provider": "the Provider's legal name",
            "customer": "the Customer's legal name",
            "targetUptime": "target uptime, e.g. 99.9% per calendar month",
            "targetResponseTime": "target support response time",
            "supportChannel": "where support requests are sent",
            "subscriptionPeriod": "the subscription period",
            "uptimeCredit": "how the uptime service credit is calculated",
            "responseTimeCredit": "how the response-time service credit is calculated",
            "scheduledDowntime": "what counts as scheduled downtime",
        },
    },
}

# Common Paper templates in catalog.json that we cannot generate yet.
UNSUPPORTED: list[dict[str, str]] = [
    {"name": "Cloud Service Agreement (CSA)", "blurb": "Full subscription cloud / SaaS contract."},
    {"name": "Professional Services Agreement (PSA)", "blurb": "Consulting / implementation services under statements of work."},
    {"name": "Data Processing Agreement (DPA)", "blurb": "GDPR-style data-protection terms for processing personal data."},
    {"name": "Software License Agreement", "blurb": "Licensing on-premise or downloadable software."},
    {"name": "Partnership Agreement", "blurb": "Referral, reseller, or co-marketing partnership between two companies."},
    {"name": "Business Associate Agreement (BAA)", "blurb": "HIPAA terms for handling protected health information."},
    {"name": "Pilot Agreement", "blurb": "Time-limited proof-of-concept evaluation of a product."},
]


def catalog_prompt() -> str:
    """A block describing every supported and unsupported document type."""
    lines = ["Supported document types (docId -> what it is and its Key Terms):"]
    for doc_id, meta in SUPPORTED.items():
        terms = ", ".join(f"{k} ({v})" for k, v in meta["key_terms"].items())
        lines.append(f"- {doc_id}: {meta['name']}. {meta['blurb']} Key Terms: {terms}.")
    lines.append("")
    lines.append("NOT supported yet (offer the closest supported type instead):")
    for meta in UNSUPPORTED:
        lines.append(f"- {meta['name']}: {meta['blurb']}")
    return "\n".join(lines)
