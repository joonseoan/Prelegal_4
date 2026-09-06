import pytest

DOC = {
    "doc_id": "mutual-nda",
    "title": "Acme / Globex MNDA",
    "payload": {"nda": {"purpose": "evaluate a partnership"}, "generic": {}},
}


@pytest.fixture
def auth(client):
    token = client.post(
        "/auth/signup", json={"email": "casey@example.com", "password": "correct horse"}
    ).json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_documents_require_authentication(client):
    assert client.get("/documents").status_code == 401
    assert client.post("/documents", json=DOC).status_code == 401


def test_save_then_list_and_fetch(client, auth):
    created = client.post("/documents", json=DOC, headers=auth)
    assert created.status_code == 201
    summary = created.json()
    assert summary["title"] == DOC["title"]
    assert "payload" not in summary

    listing = client.get("/documents", headers=auth).json()
    assert [d["id"] for d in listing] == [summary["id"]]

    detail = client.get(f"/documents/{summary['id']}", headers=auth).json()
    assert detail["payload"] == DOC["payload"]


def test_list_is_newest_first(client, auth):
    client.post("/documents", json={**DOC, "title": "First"}, headers=auth)
    client.post("/documents", json={**DOC, "title": "Second"}, headers=auth)
    titles = [d["title"] for d in client.get("/documents", headers=auth).json()]
    assert titles == ["Second", "First"]


def test_save_rejects_blank_title(client, auth):
    bad = client.post("/documents", json={**DOC, "title": "  "}, headers=auth)
    assert bad.status_code == 422


def test_update_replaces_the_document_in_place(client, auth):
    doc_id = client.post("/documents", json=DOC, headers=auth).json()["id"]

    changed = {
        "doc_id": "sla",
        "title": "Acme / Globex SLA",
        "payload": {"nda": {}, "generic": {"values": {"provider": "Acme"}}},
    }
    updated = client.put(f"/documents/{doc_id}", json=changed, headers=auth)
    assert updated.status_code == 200
    assert updated.json()["id"] == doc_id
    assert updated.json()["title"] == "Acme / Globex SLA"

    listing = client.get("/documents", headers=auth).json()
    assert len(listing) == 1
    assert listing[0]["title"] == "Acme / Globex SLA"

    detail = client.get(f"/documents/{doc_id}", headers=auth).json()
    assert detail["doc_id"] == "sla"
    assert detail["payload"] == changed["payload"]
    assert detail["updated_at"] >= detail["created_at"]


def test_update_rejects_another_users_document(client, auth):
    doc_id = client.post("/documents", json=DOC, headers=auth).json()["id"]
    other = client.post(
        "/auth/signup", json={"email": "dana@example.com", "password": "correct horse"}
    ).json()["token"]
    resp = client.put(
        f"/documents/{doc_id}",
        json={**DOC, "title": "hijacked"},
        headers={"Authorization": f"Bearer {other}"},
    )
    assert resp.status_code == 404
    assert client.get(f"/documents/{doc_id}", headers=auth).json()["title"] == DOC["title"]


def test_update_requires_authentication(client):
    assert client.put("/documents/1", json=DOC).status_code == 401


def test_delete_removes_the_document(client, auth):
    doc_id = client.post("/documents", json=DOC, headers=auth).json()["id"]
    assert client.delete(f"/documents/{doc_id}", headers=auth).status_code == 204
    assert client.get(f"/documents/{doc_id}", headers=auth).status_code == 404


def test_a_user_cannot_see_another_users_documents(client, auth):
    doc_id = client.post("/documents", json=DOC, headers=auth).json()["id"]
    other = client.post(
        "/auth/signup", json={"email": "dana@example.com", "password": "correct horse"}
    ).json()["token"]
    other_auth = {"Authorization": f"Bearer {other}"}
    assert client.get("/documents", headers=other_auth).json() == []
    assert client.get(f"/documents/{doc_id}", headers=other_auth).status_code == 404
    assert client.delete(f"/documents/{doc_id}", headers=other_auth).status_code == 404
