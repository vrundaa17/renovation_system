import json

from app.db import get_conn


def get_data(project_id: str, kind: str, default=None):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT value FROM project_data WHERE project_id = ? AND kind = ?",
            (project_id, kind),
        ).fetchone()
    return json.loads(row["value"]) if row else default


def set_data(project_id: str, kind: str, value) -> None:
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO project_data (project_id, kind, value) VALUES (?, ?, ?)
               ON CONFLICT(project_id, kind) DO UPDATE SET value = excluded.value""",
            (project_id, kind, json.dumps(value)),
        )