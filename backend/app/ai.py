"""LLM drafting via LiteLLM -> OpenRouter -> gpt-oss-120b on Cerebras.

Call shape follows .claude/skills/cerebras/SKILL.md: `only: ["cerebras"]` pins the
provider and `max_tokens` keeps the request inside the account's credit budget.
`_complete` falls back to default OpenRouter routing if the Cerebras route fails
(e.g. no credit), per the CLAUDE.md AI-design note.

- POST /ai/chat    - conversational drafting; returns a reply plus the full NDA.
- POST /ai/extract - one-shot field extraction from a block of text (not used by
  the UI; kept for tests / scripting).
"""

import logging
import os
from typing import Literal

from fastapi import APIRouter, HTTPException, status
from litellm import completion
from pydantic import BaseModel, Field

from app.models import ExtractRequest

logger = logging.getLogger(__name__)

MODEL = "openrouter/openai/gpt-oss-120b"
EXTRA_BODY = {"provider": {"only": ["cerebras"]}}

router = APIRouter(prefix="/ai", tags=["ai"])


class MissingApiKey(RuntimeError):
    """Raised when the OpenRouter key is not configured."""


def _complete(**kwargs):
    """`completion()` pinned to Cerebras, falling back to default routing once."""
    if not os.environ.get("OPENROUTER_API_KEY"):
        raise MissingApiKey("OPENROUTER_API_KEY is not set")
    try:
        return completion(extra_body=EXTRA_BODY, **kwargs)
    except Exception:
        logger.warning("Cerebras call failed; retrying without the provider pin", exc_info=True)
        return completion(**kwargs)


# --------------------------------------------------------------------------- #
# Shared NDA shape - mirrors frontend/lib/nda.ts `NdaData` field for field so
# the client can drop the response straight into state.
# --------------------------------------------------------------------------- #
class PartyModel(BaseModel):
    company: str = ""
    signatory: str = ""
    title: str = ""
    noticeAddress: str = ""


class NdaModel(BaseModel):
    purpose: str = ""
    effectiveDate: str = ""
    mndaTermMode: Literal["years", "open"] = "years"
    mndaTermYears: int = 1
    confTermMode: Literal["years", "perpetuity"] = "years"
    confTermYears: int = 1
    governingLaw: str = ""
    jurisdiction: str = ""
    party1: PartyModel = Field(default_factory=PartyModel)
    party2: PartyModel = Field(default_factory=PartyModel)


# --------------------------------------------------------------------------- #
# Chat
# --------------------------------------------------------------------------- #
class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    nda: NdaModel


class ChatResponse(BaseModel):
    reply: str
    nda: NdaModel


_CHAT_SYSTEM = (
    "You help a user draft a Common Paper Mutual NDA by chatting with them. Ask "
    "one short question at a time about the fields that are still missing or "
    "unclear, in a natural order (the two parties first, then purpose, effective "
    "date, terms, governing law and jurisdiction). When the user gives you "
    "information, fill it into the NDA. Always return the COMPLETE nda object, "
    "carrying over everything already set. Keep replies to one or two sentences. "
    "Use yyyy-mm-dd for effectiveDate. Set mndaTermMode to 'open' (or "
    "confTermMode to 'perpetuity') when the user wants no fixed end date. When "
    "every field is filled, say so and invite the user to review and download.\n\n"
    "Current NDA JSON:\n"
)


def run_chat(messages: list[ChatMessage], nda: NdaModel) -> ChatResponse:
    llm_messages = [{"role": "system", "content": _CHAT_SYSTEM + nda.model_dump_json()}]
    llm_messages += [{"role": m.role, "content": m.content} for m in messages]
    response = _complete(
        model=MODEL,
        messages=llm_messages,
        response_format=ChatResponse,
        reasoning_effort="low",
        max_tokens=4000,
    )
    return ChatResponse.model_validate_json(response.choices[0].message.content)


@router.post("/chat", response_model=ChatResponse)
def chat(body: ChatRequest) -> ChatResponse:
    try:
        return run_chat(body.messages, body.nda)
    except MissingApiKey:
        logger.exception("AI chat is not configured")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI chat is not configured",
        )
    except Exception:
        logger.exception("AI chat failed")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI chat failed",
        )


# --------------------------------------------------------------------------- #
# One-shot extraction (kept for tests / scripting; the UI uses /chat)
# --------------------------------------------------------------------------- #
class ExtractedNda(BaseModel):
    party1_company: str
    party2_company: str
    purpose: str
    effective_date: str
    governing_law: str
    jurisdiction: str
    mnda_term_years: int
    conf_term_years: int


_EXTRACT_PROMPT = (
    "Extract mutual NDA cover-page fields from the text below. Both sides are "
    "mutual parties (no disclosing/receiving distinction). Use an empty string "
    "for anything not stated, 0 for a term that runs until terminated or in "
    "perpetuity, and ISO yyyy-mm-dd for the effective date. Text:\n\n"
)


def extract_fields(text: str) -> ExtractedNda:
    """Ask the model to pull structured NDA fields out of free text."""
    response = _complete(
        model=MODEL,
        messages=[{"role": "user", "content": _EXTRACT_PROMPT + text}],
        response_format=ExtractedNda,
        reasoning_effort="low",
        max_tokens=4000,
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
