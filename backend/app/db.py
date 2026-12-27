import contextlib
import glob
import json
import os
import sqlite3
import uuid
from datetime import datetime

from app.config import DB_PATH, DEFAULT_NAME, UPLOAD_DIR

SCHEMA = """
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created TEXT NOT NULL,
    owner_id TEXT
);
CREATE TABLE IF NOT EXISTS project_data (
    project_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (project_id, kind)
);
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires TEXT NOT NULL
);
"""

# Data kinds saved by the earlier JSON version, and their old file endings
OLD_FILES = {"regions": "_regions.json", "scale": "_scale.json", "designs": "_designs.json"}


@contextlib.contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    with get_conn() as conn:
        conn.executescript(SCHEMA)
        cols = [r["name"] for r in conn.execute("PRAGMA table_info(projects)")]
        if "owner_id" not in cols:
            conn.execute("ALTER TABLE projects ADD COLUMN owner_id TEXT")
    import_existing_files()


def import_existing_files():
    """Copy projects saved as JSON files by the earlier version. Safe to run on every start."""
    with get_conn() as conn:
        photos = glob.glob(os.path.join(UPLOAD_DIR, "*.jpg")) + glob.glob(os.path.join(UPLOAD_DIR, "*.png"))
        for path in photos:
            pid = os.path.splitext(os.path.basename(path))[0]
            try:
                uuid.UUID(pid)
            except ValueError:
                continue

            name = DEFAULT_NAME
            created = datetime.fromtimestamp(os.path.getmtime(path)).isoformat(timespec="seconds")
            meta_path = os.path.join(UPLOAD_DIR, f"{pid}_meta.json")
            if os.path.exists(meta_path):
                with open(meta_path) as f:
                    meta = json.load(f)
                name = meta.get("name", DEFAULT_NAME)
                created = meta.get("created") or created

            conn.execute(
                "INSERT OR IGNORE INTO projects (id, name, created) VALUES (?, ?, ?)",
                (pid, name, created),
            )
            for kind, suffix in OLD_FILES.items():
                file_path = os.path.join(UPLOAD_DIR, f"{pid}{suffix}")
                if os.path.exists(file_path):
                    with open(file_path) as f:
                        conn.execute(
                            "INSERT OR IGNORE INTO project_data (project_id, kind, value) VALUES (?, ?, ?)",
                            (pid, kind, f.read()),
                        )