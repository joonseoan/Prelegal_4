"""The LLM call is mocked - these tests never reach OpenRouter."""

import json
from types import SimpleNamespace

import pytest

from app import ai

EMPTY_NDA = {
    "purpose": "",
    "effectiveDate": "",
    "mndaTermMode": "years",
    "mndaTermYears": 1,
    "confTermMode": "years",
    "confTermYears": 1,
    "governingLaw": "",
    "jurisdiction": "",
    "party1": {"company": "", "signatory": "", "title": "", "noticeAddress": ""},
    "party2": {"company": "", "signatory": "", "title": "", "noticeAddress": ""},
}


def _fake_response(payload: dict):
    message = SimpleNamespace(content=json.dumps(payload))
    return SimpleNamespace(choices=[SimpleNamespace(message=message)])


@pytest.fixture
def _api_key(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")


def test_chat_returns_reply_and_updated_nda(client, monkeypatch, _api_key):
    updated = {**EMPTY_NDA, "party1": {**EMPTY_NDA["party1"], "company": "Acme Inc."}}
    payload = {"reply": "Got it. Who is the other party?", "nda": updated}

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
    assert body["nda"]["party1"]["company"] == "Acme Inc."
    # system prompt carries the current NDA; history is forwarded
    assert captured["messages"][0]["role"] == "system"
    assert captured["messages"][-1]["content"] == "Party 1 is Acme Inc."
    assert captured["extra_body"] == {"provider": {"only": ["cerebras"]}}


def test_chat_falls_back_when_cerebras_call_fails(client, monkeypatch, _api_key):
    payload = {"reply": "ok", "nda": EMPTY_NDA}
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
