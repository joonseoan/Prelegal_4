"""Per-user store of generated documents (the "My documents" history).

Every endpoint requires a signed-in user (`current_user`) and only ever touches
rows owned by that user. `payload` is the drafter's state snapshot, stored as a
JSON string and returned parsed. Like the rest of the DB, this is wiped on start.

The drafter keeps one row per document: the first save is a POST, later saves of
the same document are a PUT to `/documents/{id}` that replaces it in place.
"""

import json

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import current_user
from app.db import get_connection
from app.models import (
    DocumentDetail,
    DocumentSummary,
    SaveDocumentRequest,
    UserResponse,
)

router = APIRouter(prefix="/documents", tags=["documents"])

_SUMMARY_COLS = "id, doc_id, title, created_at, updated_at"


def _summary(conn, document_id: int) -> DocumentSummary:
    row = conn.execute(
        f"SELECT {_SUMMARY_COLS} FROM documents WHERE id = ?", (document_id,)
    ).fetchone()
    return DocumentSummary(**dict(row))


@router.post("", response_model=DocumentSummary, status_code=status.HTTP_201_CREATED)
def save_document(
    body: SaveDocumentRequest, user: UserResponse = Depends(current_user)
) -> DocumentSummary:
    with get_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO documents (user_id, doc_id, title, payload) "
            "VALUES (?, ?, ?, ?)",
            (user.id, body.doc_id, body.title, json.dumps(body.payload)),
        )
        return _summary(conn, int(cursor.lastrowid))


@router.get("", response_model=list[DocumentSummary])
def list_documents(
    user: UserResponse = Depends(current_user),
) -> list[DocumentSummary]:
    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT {_SUMMARY_COLS} FROM documents "
            "WHERE user_id = ? ORDER BY updated_at DESC, id DESC",
            (user.id,),
        ).fetchall()
    return [DocumentSummary(**dict(r)) for r in rows]


def _owned_row(document_id: int, user_id: int):
    with get_connection() as conn:
        row = conn.execute(
            f"SELECT {_SUMMARY_COLS}, payload FROM documents "
            "WHERE id = ? AND user_id = ?",
            (document_id, user_id),
        ).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="document not found"
        )
    return row


@router.get("/{document_id}", response_model=DocumentDetail)
def get_document(
    document_id: int, user: UserResponse = Depends(current_user)
) -> DocumentDetail:
    row = _owned_row(document_id, user.id)
    data = dict(row)
    data["payload"] = json.loads(data["payload"])
    return DocumentDetail(**data)


@router.put("/{document_id}", response_model=DocumentSummary)
def update_document(
    document_id: int,
    body: SaveDocumentRequest,
    user: UserResponse = Depends(current_user),
) -> DocumentSummary:
    _owned_row(document_id, user.id)
    with get_connection() as conn:
        conn.execute(
            "UPDATE documents "
            "SET doc_id = ?, title = ?, payload = ?, updated_at = datetime('now') "
            "WHERE id = ? AND user_id = ?",
            (body.doc_id, body.title, json.dumps(body.payload), document_id, user.id),
        )
        return _summary(conn, document_id)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int, user: UserResponse = Depends(current_user)
) -> None:
    _owned_row(document_id, user.id)
    with get_connection() as conn:
        conn.execute(
            "DELETE FROM documents WHERE id = ? AND user_id = ?",
            (document_id, user.id),
        )
