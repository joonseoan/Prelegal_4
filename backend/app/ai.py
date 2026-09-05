"""LLM drafting via LiteLLM -> OpenRouter -> gpt-oss-120b on Cerebras.

Call shape follows .claude/skills/cerebras/SKILL.md: `only: ["cerebras"]` pins the
provider and `max_tokens` keeps the request inside the account's credit budget.

Foundation only: this endpoint exists and is unit-tested, but the frontend does
not call it yet.
"""

import os

from fastapi import APIRouter, HTTPException, status
from litellm import completion
from pydantic import BaseModel

from app.models import ExtractRequest

MODEL = "openrouter/openai/gpt-oss-120b"
EXTRA_BODY = {"provider": {"only": ["cerebras"]}}

_PROMPT = (
    "Extract the mutual NDA cover-page fields from the text below. "
    "Return the two party names, the stated business purpose, and the "
    "confidentiality term in whole years. Text:\n\n"
)

router = APIRouter(prefix="/ai", tags=["ai"])


class ExtractedNda(BaseModel):
    disclosing_party: str
    receiving_party: str
    purpose: str
    term_years: int


def extract_fields(text: str) -> ExtractedNda:
    """Ask the model to pull structured NDA fields out of free text."""
    if not os.environ.get("OPENROUTER_API_KEY"):
        raise RuntimeError("OPENROUTER_API_KEY is not set")
    response = completion(
        model=MODEL,
        messages=[{"role": "user", "content": _PROMPT + text}],
        response_format=ExtractedNda,
        reasoning_effort="low",
        max_tokens=4000,
        extra_body=EXTRA_BODY,
    )
    return ExtractedNda.model_validate_json(response.choices[0].message.content)


@router.post("/extract", response_model=ExtractedNda)
def extract(body: ExtractRequest) -> ExtractedNda:
    try:
        return extract_fields(body.text)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"LLM extraction failed: {exc}",
        )
