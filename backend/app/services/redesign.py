import os
from typing import Optional

import cv2
import numpy as np

from app.config import UPLOAD_DIR
from app.data.materials import find_material
from app.services.store import get_data

# How strongly the material colour shows: 0 = no change, 1 = solid colour.
BLEND = 0.45

# Preview colours in BGR order (OpenCV's order).
PREVIEW_COLORS = {
    "paint": (200, 220, 235),          # light beige
    "stone": (120, 140, 160),          # grey-brown stone
    "tiles": (60, 100, 180),           # terracotta
    "texture": (170, 170, 170),        # light grey
    "glass_railing": (230, 215, 170),  # pale blue glass
    "metal_railing": (90, 90, 90),     # dark grey metal
    "panels": (50, 80, 120),           # brown panels
}


def _polygon_mask(points: list, h: int, w: int) -> np.ndarray:
    mask = np.zeros((h, w), dtype=np.uint8)
    pts = np.array(points, dtype=np.float32).reshape(-1, 2).astype(np.int32)
    cv2.fillPoly(mask, [pts], 255)
    return mask


def generate_redesign(
    project_id: str,
    original_path: str,
    regions: list,
    out_path: Optional[str] = None,
) -> str:
    """Paint each material region onto the photo, leaving every window untouched."""
    img = cv2.imread(original_path)
    if img is None:
        raise ValueError("Could not read the original image.")

    h, w = img.shape[:2]
    result = img.copy()

    # One mask covering every window, so no material is painted over one.
    window_mask = np.zeros((h, w), dtype=np.uint8)
    for region in regions:
        if region.get("label") == "Window":
            window_mask = np.maximum(window_mask, _polygon_mask(region["points"], h, w))

    for region in regions:
        material_id = region.get("material_id")
        if not material_id or region.get("label") == "Window":
            continue
        if find_material(material_id) is None or material_id not in PREVIEW_COLORS:
            continue

        mask = _polygon_mask(region["points"], h, w)
        mask[window_mask == 255] = 0  # remove window pixels from this material's area

        selected = mask == 255
        if not selected.any():
            continue

        colour = np.array(PREVIEW_COLORS[material_id], dtype=np.float32)
        blended = img[selected].astype(np.float32) * (1 - BLEND) + colour * BLEND
        result[selected] = blended.astype(np.uint8)

    target = out_path or os.path.join(UPLOAD_DIR, f"{project_id}_redesign.png")
    cv2.imwrite(target, result)
    return target


def redesign_path(project_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_redesign.png")


def load_regions(project_id: str) -> list:
    return get_data(project_id, "regions", [])