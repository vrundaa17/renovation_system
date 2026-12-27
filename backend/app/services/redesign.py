import os
from typing import Optional

import cv2
import numpy as np

from app.config import UPLOAD_DIR
from app.services.store import get_data


BLEND = 0.45

PREVIEW_COLORS = {
    "paint": (200, 220, 235),
    "stone": (120, 140, 160),
    "tiles": (60, 100, 180),
    "texture": (170, 170, 170),
    "glass_railing": (230, 215, 170),
    "metal_railing": (90, 90, 90),
    "panels": (50, 80, 120),
}


def _hex_to_bgr(value: str) -> Optional[tuple]:
    h = value.strip().lstrip("#")
    if len(h) != 6:
        return None
    try:
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    except ValueError:
        return None
    return (b, g, r)


def _colour_for(region: dict) -> Optional[tuple]:
    """The colour the user picked for this shape, or the material's default."""
    if region.get("color"):
        picked = _hex_to_bgr(region["color"])
        if picked is not None:
            return picked
    return PREVIEW_COLORS.get(region.get("material_id"))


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

    window_mask = np.zeros((h, w), dtype=np.uint8)
    for region in regions:
        if region.get("label") == "Window":
            window_mask = np.maximum(window_mask, _polygon_mask(region["points"], h, w))

    for region in regions:
        if not region.get("material_id") or region.get("label") == "Window":
            continue
        colour = _colour_for(region)
        if colour is None:
            continue

        mask = _polygon_mask(region["points"], h, w)
        mask[window_mask == 255] = 0

        selected = mask == 255
        if not selected.any():
            continue

        colour_arr = np.array(colour, dtype=np.float32)
        blended = img[selected].astype(np.float32) * (1 - BLEND) + colour_arr * BLEND
        result[selected] = blended.astype(np.uint8)

    target = out_path or os.path.join(UPLOAD_DIR, f"{project_id}_redesign.png")
    cv2.imwrite(target, result)
    return target


def redesign_path(project_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_redesign.png")


def load_regions(project_id: str) -> list:
    return get_data(project_id, "regions", [])