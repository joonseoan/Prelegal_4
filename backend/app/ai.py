"""LLM drafting via LiteLLM -> OpenRouter -> gpt-oss-120b on Cerebras.

Call shape follows .claude/skills/cerebras/SKILL.md: `only: ["cerebras"]` pins the
provider and `max_tokens` keeps the request inside the account's credit budget.

Foundation only: this endpoint exists and is unit-tested, but the frontend does
not call it yet. `ExtractedNda` mirrors the drafter's editable Cover Page inputs
(see frontend/lib/nda.ts `NdaData`) so it can be wired in later without a rewrite.
"""

import logging
import os

from fastapi import APIRouter, HTTPException, status
from litellm import completion
from pydantic import BaseModel

from app.models import ExtractRequest

logger = logging.getLogger(__name__)

MODEL = "openrouter/openai/gpt-oss-120b"
EXTRA_BODY = {"provider": {"only": ["cerebras"]}}

_PROMPT = (
    "Extract mutual NDA cover-page fields from the text below. Both sides are "
    "mutual parties (no disclosing/receiving distinction). Use an empty string "
    "for anything not stated, 0 for a term that runs until terminated or in "
    "perpetuity, and ISO yyyy-mm-dd for the effective date. Text:\n\n"
)

router = APIRouter(prefix="/ai", tags=["ai"])


class MissingApiKey(RuntimeError):
    """Raised when the OpenRouter key is not configured."""


class ExtractedNda(BaseModel):
    party1_company: str
    party2_company: str
    purpose: str
    effective_date: str
    governing_law: str
    jurisdiction: str
    mnda_term_years: int
    conf_term_years: int


def extract_fields(text: str) -> ExtractedNda:
    """Ask the model to pull structured NDA fields out of free text."""
    if not os.environ.get("OPENROUTER_API_KEY"):
        raise MissingApiKey("OPENROUTER_API_KEY is not set")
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
    except MissingApiKey:
        logger.exception("AI extract is not configured")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI extraction is not configured",
        )
    except Exception:
        logger.exception("AI extract failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI extraction failed",
        )
