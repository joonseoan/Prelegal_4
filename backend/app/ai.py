"""LLM drafting via LiteLLM -> OpenRouter -> gpt-oss-120b on Cerebras.

Call shape follows .claude/skills/cerebras/SKILL.md: `only: ["cerebras"]` pins the
provider and `max_tokens` keeps the request inside the account's credit budget.
`_complete` falls back to default OpenRouter routing if the Cerebras route fails
(e.g. no credit), per the CLAUDE.md AI-design note.

- POST /ai/chat    - conversational drafting; returns a reply plus the full NDA.
- POST /ai/extract - one-shot field extraction from a block of text (not used by
  the UI; kept for tests / scripting).
"""

import json
import logging
import os
from typing import Literal

from fastapi import APIRouter, HTTPException, status
from litellm import completion
from pydantic import BaseModel, Field

from app.documents import SUPPORTED, catalog_prompt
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


class KeyTermValue(BaseModel):
    token: str
    value: str


class GenericDocModel(BaseModel):
    """Deal-specific state for every document type except the Mutual NDA.

    `values` is a list of `{token, value}` pairs rather than an open map:
    strict Structured Outputs (Cerebras) rejects an object with no declared
    properties. `frontend/lib/api.ts` converts to/from a plain record.
    """

    values: list[KeyTermValue] = Field(default_factory=list)
    party1: PartyModel = Field(default_factory=PartyModel)
    party2: PartyModel = Field(default_factory=PartyModel)


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    docId: str = "mutual-nda"
    nda: NdaModel = Field(default_factory=NdaModel)
    generic: GenericDocModel = Field(default_factory=GenericDocModel)


class ChatResponse(BaseModel):
    reply: str
    docId: str
    nda: NdaModel
    generic: GenericDocModel


_CHAT_SYSTEM = (
    "You help a user draft a legal agreement by chatting with them.\n\n"
    + catalog_prompt()
    + "\n\n"
    "How to work:\n"
    "1. First establish which document type the user wants and set `docId` to it. "
    "If they ask for a type that is NOT supported, say plainly that you cannot "
    "generate it, name the closest supported type, and set `docId` to that "
    "closest type before continuing.\n"
    "2. Ask ONE short question at a time about the fields that are still missing "
    "or unclear, the two parties first. Whenever any field is still empty or "
    "ambiguous, your reply MUST end with exactly one specific question asking for "
    "the next missing piece.\n"
    "3. When the user gives information, fill it in. For docId 'mutual-nda' use "
    "the `nda` object (yyyy-mm-dd for effectiveDate; mndaTermMode 'open' / "
    "confTermMode 'perpetuity' when there is no fixed end date). For every other "
    "docId add each Key Term to `generic.values` as a {token, value} entry, and "
    "put the two parties into `generic.party1` / `generic.party2`.\n"
    "4. Always return the COMPLETE object, carrying over everything already set. "
    "Keep replies to one or two sentences.\n"
    "5. Only when every field is filled: say the draft is complete and invite the "
    "user to review and download (no question needed then).\n\n"
    "Current state JSON:\n"
)


def run_chat(
    messages: list[ChatMessage], doc_id: str, nda: NdaModel, generic: GenericDocModel
) -> ChatResponse:
    if doc_id not in SUPPORTED:
        doc_id = "mutual-nda"
    state = {"docId": doc_id, "nda": nda.model_dump(), "generic": generic.model_dump()}
    llm_messages = [
        {"role": "system", "content": _CHAT_SYSTEM + json.dumps(state)}
    ]
    llm_messages += [{"role": m.role, "content": m.content} for m in messages]
    response = _complete(
        model=MODEL,
        messages=llm_messages,
        response_format=ChatResponse,
        reasoning_effort="low",
        max_tokens=4000,
    )
    result = ChatResponse.model_validate_json(response.choices[0].message.content)
    if result.docId not in SUPPORTED:
        result.docId = doc_id
    return result


@router.post("/chat", response_model=ChatResponse)
def chat(body: ChatRequest) -> ChatResponse:
    try:
        return run_chat(body.messages, body.docId, body.nda, body.generic)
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
