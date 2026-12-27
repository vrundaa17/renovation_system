import glob
import os
from datetime import datetime

from app.config import UPLOAD_DIR
from app.db import get_conn


def save_meta(project_id: str, name: str, owner_id: str | None = None) -> None:
    """Create the project row if it is new, then set its name. Owner is set on creation."""
    now = datetime.now().isoformat(timespec="seconds")
    with get_conn() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO projects (id, name, created, owner_id) VALUES (?, ?, ?, ?)",
            (project_id, name, now, owner_id),
        )
        conn.execute("UPDATE projects SET name = ? WHERE id = ?", (name, project_id))


def owner_of(project_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT owner_id FROM projects WHERE id = ?", (project_id,)).fetchone()
    return row["owner_id"] if row else None


def list_projects(owner_id: str) -> list:
    """Only the projects this user owns, newest first."""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, name, created FROM projects WHERE owner_id = ? ORDER BY created DESC",
            (owner_id,),
        ).fetchall()
    return [{"project_id": r["id"], "name": r["name"], "created": r["created"]} for r in rows]


def delete_project(project_id: str) -> None:
    """Remove the project's row, its stored data, and every file it created."""
    with get_conn() as conn:
        conn.execute("DELETE FROM project_data WHERE project_id = ?", (project_id,))
        conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))

    for path in glob.glob(os.path.join(UPLOAD_DIR, f"{project_id}*")):
        try:
            os.remove(path)
        except OSError:
            pass