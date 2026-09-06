"""Signup, signin, and opaque bearer-token sessions against the temporary DB.

A session is a random token row in the `sessions` table. `signup` and `signin`
mint one; `current_user` resolves the `Authorization: Bearer <token>` header to a
user row and is the dependency every protected endpoint uses. The table is
recreated on every start, so all tokens are invalid after a restart.
"""

import sqlite3

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.db import get_connection
from app.models import AuthResponse, Credentials, UserResponse
from app.security import hash_password, new_token, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


def _issue_token(conn: sqlite3.Connection, user_id: int) -> str:
    token = new_token()
    conn.execute(
        "INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user_id)
    )
    return token


def current_user(authorization: str = Header(default="")) -> UserResponse:
    """Resolve a bearer token to the signed-in user, or 401."""
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="not signed in"
        )
    with get_connection() as conn:
        row = conn.execute(
            "SELECT u.id, u.email FROM sessions s "
            "JOIN users u ON u.id = s.user_id WHERE s.token = ?",
            (token,),
        ).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid session"
        )
    return UserResponse(id=row["id"], email=row["email"])


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(body: Credentials) -> AuthResponse:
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
        user_id = int(cursor.lastrowid)
        token = _issue_token(conn, user_id)
        return AuthResponse(id=user_id, email=body.email, token=token)


@router.post("/signin", response_model=AuthResponse)
def signin(body: Credentials) -> AuthResponse:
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
        token = _issue_token(conn, row["id"])
        return AuthResponse(id=row["id"], email=row["email"], token=token)


@router.get("/me", response_model=UserResponse)
def me(user: UserResponse = Depends(current_user)) -> UserResponse:
    return user


@router.post("/signout", status_code=status.HTTP_204_NO_CONTENT)
def signout(authorization: str = Header(default="")) -> None:
    _, _, token = authorization.partition(" ")
    if token:
        with get_connection() as conn:
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
