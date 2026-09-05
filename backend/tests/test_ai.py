"""The LLM call is mocked - these tests never reach OpenRouter."""

import json
from types import SimpleNamespace

import pytest

from app import ai


def _fake_response(payload: dict):
    message = SimpleNamespace(content=json.dumps(payload))
    return SimpleNamespace(choices=[SimpleNamespace(message=message)])


@pytest.fixture(autouse=True)
def _set_api_key(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")


def test_extract_returns_structured_fields(client, monkeypatch):
    payload = {
        "disclosing_party": "Acme Inc.",
        "receiving_party": "Beta LLC",
        "purpose": "evaluating a partnership",
        "term_years": 3,
    }
    captured = {}

    def fake_completion(**kwargs):
        captured.update(kwargs)
        return _fake_response(payload)

    monkeypatch.setattr(ai, "completion", fake_completion)

    response = client.post("/ai/extract", json={"text": "Acme and Beta ..."})

    assert response.status_code == 200
    assert response.json() == payload
    assert captured["model"] == ai.MODEL
    assert captured["extra_body"] == {"provider": {"only": ["cerebras"]}}
    assert captured["max_tokens"] == 4000


def test_extract_reports_upstream_failure_as_502(client, monkeypatch):
    def boom(**kwargs):
        raise RuntimeError("cerebras unavailable")

    monkeypatch.setattr(ai, "completion", boom)

    response = client.post("/ai/extract", json={"text": "whatever"})

    assert response.status_code == 502


def test_extract_rejects_blank_text(client):
    response = client.post("/ai/extract", json={"text": "   "})
    assert response.status_code == 422
