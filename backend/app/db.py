"""SQLite access for the temporary V1 database.

The database is disposable: `init_db()` deletes any existing file and recreates
the schema, so every container start begins from clean `users`, `sessions`, and
`documents` tables.
"""

import os
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

_DEFAULT_PATH = "/tmp/prelegal.db"

_SCHEMA = """
CREATE TABLE users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE documents (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id),
    doc_id     TEXT NOT NULL,
    title      TEXT NOT NULL,
    payload    TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
"""


def db_path() -> Path:
    """Location of the SQLite file (override with PRELEGAL_DB_PATH)."""
    return Path(os.environ.get("PRELEGAL_DB_PATH", _DEFAULT_PATH))


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    """Yield a connection, commit on success, always close."""
    conn = sqlite3.connect(db_path())
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    """Drop the existing database file and recreate an empty schema.

    Called once from the app lifespan. The container runs a single uvicorn
    worker with no reload, so this fires exactly once per start - which is the
    intended "fresh database every container boot" behaviour. Do not run this
    app with --workers > 1 or --reload without rethinking this.
    """
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.unlink(missing_ok=True)
    with get_connection() as conn:
        conn.executescript(_SCHEMA)
