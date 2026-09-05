"""Signup and signin against the temporary users table.

Foundation only: this stores users and checks passwords. There is no session or
token layer yet, and the frontend does not call these endpoints.
"""

import sqlite3

from fastapi import APIRouter, HTTPException, status

from app.db import get_connection
from app.models import Credentials, UserResponse
from app.security import hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def signup(body: Credentials) -> UserResponse:
    with get_connection() as conn:
        try:
            cursor = conn.execute(
                "INSERT INTO users (email, password_hash) VALUES (?, ?)",
                (body.email, hash_password(body.password)),
            )
        except sqlite3.IntegrityError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="email already registered",
            )
        return UserResponse(id=int(cursor.lastrowid), email=body.email)


@router.post("/signin", response_model=UserResponse)
def signin(body: Credentials) -> UserResponse:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, email, password_hash FROM users WHERE email = ?",
            (body.email,),
        ).fetchone()
    if row is None or not verify_password(body.password, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="invalid email or password",
        )
    return UserResponse(id=row["id"], email=row["email"])
