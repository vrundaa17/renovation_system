import cv2
import numpy as np
from fastapi import HTTPException

DEDUCT_FROM = ("Main Wall", "Parapet Wall", "Pillar", "Balcony")


def polygon_area_px(points: list) -> float:
    """Area of a polygon in square pixels (shoelace formula)."""
    xs = np.array(points[0::2], dtype=float)
    ys = np.array(points[1::2], dtype=float)
    return 0.5 * abs(np.dot(xs, np.roll(ys, -1)) - np.dot(ys, np.roll(xs, -1)))


def centre_of(points: list):
    """Average of the corner points, used to decide if a window sits inside a wall."""
    xs = points[0::2]
    ys = points[1::2]
    return sum(xs) / len(xs), sum(ys) / len(ys)


def inside(outer_points: list, x: float, y: float) -> bool:
    contour = np.array(outer_points, dtype=np.float32).reshape(-1, 2)
    return cv2.pointPolygonTest(contour, (float(x), float(y)), False) >= 0


def compute_measurements(regions: list, scale: dict) -> list:
    """Area in square feet for each shape, with windows removed from walls."""
    if not scale:
        raise HTTPException(400, "Set the scale first.")

    ft_per_px = scale["ft_per_px"]
    sq_ft_per_px = ft_per_px ** 2
    scale_confidence = scale.get("confidence", "Reference-based estimate")

    windows = [r for r in regions if r["label"] == "Window"]
    results = []

    for i, r in enumerate(regions):
        dims = r.get("dimensions") or {}

        typed = user_area(r["label"], dims)
        if typed is not None:
            gross = typed
            basis = "User measured"
        else:
            gross = polygon_area_px(r["points"]) * sq_ft_per_px
            basis = scale_confidence
            
        deducted = 0.0
        deducted_count = 0

        if r["label"] in DEDUCT_FROM:
            for w in windows:
                cx, cy = centre_of(w["points"])
                if inside(r["points"], cx, cy):
                    deducted += polygon_area_px(w["points"]) * sq_ft_per_px
                    deducted_count += 1

        results.append({
            "index": i,
            "label": r["label"],
            "gross_area_sqft": round(gross, 1),
            "windows_removed": deducted_count,
            "windows_area_sqft": round(deducted, 1),
            "net_area_sqft": round(gross - deducted, 1),
            "length_ft": dims.get("length_ft"),
            "confidence": basis,
        })

    return results



def user_area(label: str, dims: dict):
    """Area from sizes typed by the user. None if the sizes needed are missing."""
    if not dims:
        return None
    if label == "Pillar" and all(k in dims for k in ("width_ft", "depth_ft", "height_ft")):
        perimeter = 2 * (dims["width_ft"] + dims["depth_ft"])
        return perimeter * dims["height_ft"]
    if label != "Pillar" and all(k in dims for k in ("width_ft", "height_ft")):
        return dims["width_ft"] * dims["height_ft"]
    return None