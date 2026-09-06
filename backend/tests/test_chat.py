"""The LLM call is mocked - these tests never reach OpenRouter."""

import json
from types import SimpleNamespace

import pytest

from app import ai

EMPTY_PARTY = {"company": "", "signatory": "", "title": "", "noticeAddress": ""}

EMPTY_NDA = {
    "purpose": "",
    "effectiveDate": "",
    "mndaTermMode": "years",
    "mndaTermYears": 1,
    "confTermMode": "years",
    "confTermYears": 1,
    "governingLaw": "",
    "jurisdiction": "",
    "party1": dict(EMPTY_PARTY),
    "party2": dict(EMPTY_PARTY),
}

EMPTY_GENERIC = {"values": [], "party1": dict(EMPTY_PARTY), "party2": dict(EMPTY_PARTY)}


def _reply(**over):
    payload = {
        "reply": "Got it. Who is the other party?",
        "docId": "mutual-nda",
        "nda": EMPTY_NDA,
        "generic": EMPTY_GENERIC,
    }
    payload.update(over)
    return payload


def _fake_response(payload: dict):
    message = SimpleNamespace(content=json.dumps(payload))
    return SimpleNamespace(choices=[SimpleNamespace(message=message)])


@pytest.fixture
def _api_key(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")


def test_chat_returns_reply_and_updated_nda(client, monkeypatch, _api_key):
    updated = {**EMPTY_NDA, "party1": {**EMPTY_NDA["party1"], "company": "Acme Inc."}}
    payload = _reply(nda=updated)

    captured = {}

    def fake_completion(**kwargs):
        captured.update(kwargs)
        return _fake_response(payload)

    monkeypatch.setattr(ai, "completion", fake_completion)

    response = client.post(
        "/ai/chat",
        json={
            "messages": [{"role": "user", "content": "Party 1 is Acme Inc."}],
            "nda": EMPTY_NDA,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == payload["reply"]
    assert body["docId"] == "mutual-nda"
    assert body["nda"]["party1"]["company"] == "Acme Inc."
    # system prompt carries the current state; history is forwarded
    assert captured["messages"][0]["role"] == "system"
    assert "Current state JSON" in captured["messages"][0]["content"]
    assert captured["messages"][-1]["content"] == "Party 1 is Acme Inc."
    assert captured["extra_body"] == {"provider": {"only": ["cerebras"]}}


def test_chat_fills_generic_document(client, monkeypatch, _api_key):
    generic = {
        **EMPTY_GENERIC,
        "values": [
            {"token": "provider", "value": "Acme Inc."},
            {"token": "targetUptime", "value": "99.9%"},
        ],
    }
    monkeypatch.setattr(
        ai, "completion", lambda **_: _fake_response(_reply(docId="sla", generic=generic))
    )

    response = client.post(
        "/ai/chat",
        json={
            "messages": [{"role": "user", "content": "An SLA for Acme at 99.9%"}],
            "docId": "sla",
            "generic": EMPTY_GENERIC,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["docId"] == "sla"
    values = {v["token"]: v["value"] for v in body["generic"]["values"]}
    assert values["targetUptime"] == "99.9%"


def test_chat_response_schema_is_strict_output_safe(client, monkeypatch, _api_key):
    """Every object in the response schema must declare its properties -
    strict Structured Outputs (Cerebras) rejects an open {type: object} map."""

    def walk(node):
        if isinstance(node, dict):
            if node.get("type") == "object":
                assert "properties" in node or "anyOf" in node or "$ref" in node, node
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    walk(ai.ChatResponse.model_json_schema())


def test_chat_coerces_an_unknown_doc_id_back_to_the_request(
    client, monkeypatch, _api_key
):
    monkeypatch.setattr(
        ai,
        "completion",
        lambda **_: _fake_response(_reply(docId="employment-agreement")),
    )

    response = client.post(
        "/ai/chat",
        json={"messages": [{"role": "user", "content": "hi"}], "docId": "design-partner"},
    )

    assert response.status_code == 200
    assert response.json()["docId"] == "design-partner"


def test_chat_prompt_demands_a_follow_up_question(client, monkeypatch, _api_key):
    captured = {}

    def fake_completion(**kwargs):
        captured.update(kwargs)
        return _fake_response(_reply())

    monkeypatch.setattr(ai, "completion", fake_completion)
    client.post("/ai/chat", json={"messages": [{"role": "user", "content": "hi"}]})

    system = captured["messages"][0]["content"]
    assert "MUST end with exactly one specific question" in system
    assert "closest supported type" in system


def test_chat_falls_back_when_cerebras_call_fails(client, monkeypatch, _api_key):
    payload = _reply(reply="ok")
    calls = []

    def flaky_completion(**kwargs):
        calls.append(kwargs)
        if len(calls) == 1:
            raise RuntimeError("cerebras: 402 no credit")
        return _fake_response(payload)

    monkeypatch.setattr(ai, "completion", flaky_completion)

    response = client.post(
        "/ai/chat",
        json={"messages": [{"role": "user", "content": "hi"}], "nda": EMPTY_NDA},
    )

    assert response.status_code == 200
    assert len(calls) == 2
    assert "extra_body" in calls[0]
    assert "extra_body" not in calls[1]


def test_chat_without_api_key_is_500(client, monkeypatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)

    response = client.post(
        "/ai/chat",
        json={"messages": [{"role": "user", "content": "hi"}], "nda": EMPTY_NDA},
    )

    assert response.status_code == 500


def test_chat_reports_failure_as_502(client, monkeypatch, _api_key):
    def boom(**kwargs):
        raise RuntimeError("upstream is down")

    monkeypatch.setattr(ai, "completion", boom)

    response = client.post(
        "/ai/chat",
        json={"messages": [{"role": "user", "content": "hi"}], "nda": EMPTY_NDA},
    )

    assert response.status_code == 502
    assert "upstream" not in response.json()["detail"]
