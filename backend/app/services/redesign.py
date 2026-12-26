import json
import os

import cv2
import numpy as np

from app.config import UPLOAD_DIR
from app.data.materials import find_material

# How strongly the material colour shows: 0 = no change, 1 = solid colour.
# Lower values keep more of the original shading and texture.
BLEND = 0.45

# Preview colours in BGR order (OpenCV's order), chosen to look like each material.
PREVIEW_COLORS = {
    "paint": (200, 220, 235),          # light beige
    "stone": (120, 140, 160),          # grey-brown stone
    "tiles": (60, 100, 180),           # terracotta
    "texture": (170, 170, 170),        # light grey
    "glass_railing": (230, 215, 170),  # pale blue glass
    "metal_railing": (90, 90, 90),     # dark grey metal
    "panels": (50, 80, 120),           # brown panels
}


def generate_redesign(project_id: str, original_path: str, regions: list) -> str:
    """Paint each material region onto the photo and save the result. Returns the file path."""
    img = cv2.imread(original_path)
    if img is None:
        raise ValueError("Could not read the original image.")

    h, w = img.shape[:2]
    result = img.copy()

    for region in regions:
        material_id = region.get("material_id")
        if not material_id or region.get("label") == "Window":
            continue
        if find_material(material_id) is None or material_id not in PREVIEW_COLORS:
            continue

        # Build a mask: white where the shape is, black everywhere else
        mask = np.zeros((h, w), dtype=np.uint8)
        pts = np.array(region["points"], dtype=np.float32).reshape(-1, 2).astype(np.int32)
        cv2.fillPoly(mask, [pts], 255)

        selected = mask == 255
        colour = np.array(PREVIEW_COLORS[material_id], dtype=np.float32)
        blended = img[selected].astype(np.float32) * (1 - BLEND) + colour * BLEND
        result[selected] = blended.astype(np.uint8)

    out_path = os.path.join(UPLOAD_DIR, f"{project_id}_redesign.png")
    cv2.imwrite(out_path, result)
    return out_path


def redesign_path(project_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_redesign.png")


def load_regions(project_id: str) -> list:
    path = os.path.join(UPLOAD_DIR, f"{project_id}_regions.json")
    if not os.path.exists(path):
        return []
    with open(path) as f:
        return json.load(f)