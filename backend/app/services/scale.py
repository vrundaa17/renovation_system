import math

from app.services.store import get_data

REFERENCE_TYPES = ["Door", "Window", "Wall"]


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
    return get_data(project_id, "scale")