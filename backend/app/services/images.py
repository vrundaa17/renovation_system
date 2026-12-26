import os
import uuid
from io import BytesIO

from fastapi import HTTPException
from PIL import Image

from app.config import ALLOWED_TYPES, MAX_SIZE_BYTES, MIN_DIMENSION, UPLOAD_DIR


def save_uploaded_image(data: bytes, content_type: str) -> dict:
    """Check an uploaded photo and save it. Returns project info."""
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(400, "Only JPG and PNG files are allowed.")

    if len(data) > MAX_SIZE_BYTES:
        raise HTTPException(400, "File is larger than 10 MB.")

    try:
        Image.open(BytesIO(data)).verify()
        img = Image.open(BytesIO(data))
    except Exception:
        raise HTTPException(400, "The file is corrupted or is not an image.")

    width, height = img.size
    if width < MIN_DIMENSION or height < MIN_DIMENSION:
        raise HTTPException(
            400,
            f"Image resolution is too low ({width}x{height}). "
            f"Use at least {MIN_DIMENSION}x{MIN_DIMENSION} pixels.",
        )

    project_id = str(uuid.uuid4())
    ext = ".png" if img.format == "PNG" else ".jpg"
    with open(os.path.join(UPLOAD_DIR, f"{project_id}{ext}"), "wb") as f:
        f.write(data)

    return {
        "project_id": project_id,
        "width": width,
        "height": height,
        "message": "Image uploaded successfully.",
    }