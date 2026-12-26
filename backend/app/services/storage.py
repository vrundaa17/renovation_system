import glob
import os
import uuid

from fastapi import HTTPException

from app.config import UPLOAD_DIR


def check_project_id(project_id: str):
    try:
        uuid.UUID(project_id)
    except ValueError:
        raise HTTPException(400, "Invalid project ID.")


def find_project_image(project_id: str) -> str:
    """Return the saved image path for a project, or raise 404."""
    check_project_id(project_id)
    matches = glob.glob(os.path.join(UPLOAD_DIR, f"{project_id}.*"))
    if not matches:
        raise HTTPException(404, "Project not found.")
    return matches[0]


def regions_file(project_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_regions.json")