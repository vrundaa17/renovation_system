import json
import math
import os

from app.config import UPLOAD_DIR

REFERENCE_TYPES = ["Door", "Window", "Wall"]
DEFAULT_WIDTHS_FT = {"Door": 3.0, "Window": 3.0, "Wall": 20.0}

def scale_file(project_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_scale.json")


def compute_scale(x1, y1, x2, y2, known_width_ft, reference="Door", is_default=False) -> dict:
    """Feet per pixel, from a reference object of known real width."""
    if reference not in REFERENCE_TYPES:
        raise ValueError("Reference must be Door, Window or Wall.")
    
    
    pixel_length = math.hypot(x2 - x1, y2 - y1)
    if pixel_length < 1:
        raise ValueError("The two points are too close together.")
    
    confidence = "Assumption-based estimate" if is_default else "Reference-based estimate"

    return {
        "reference": reference,
        "known_width_ft": known_width_ft,
        "pixel_length": round(pixel_length, 2),
        "ft_per_px": known_width_ft / pixel_length,
        "is_default": is_default,
        "confidence": confidence,
    }


def load_scale(project_id: str):
    path = scale_file(project_id)
    if not os.path.exists(path):
        return None
    with open(path) as f:
        return json.load(f)