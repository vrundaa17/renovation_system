import cv2
import numpy as np
from fastapi import HTTPException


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
    confidence = scale.get("confidence", "Reference-based estimate")

    windows = [r for r in regions if r["label"] == "Window"]
    results = []

    for i, r in enumerate(regions):
        gross = polygon_area_px(r["points"]) * sq_ft_per_px
        deducted = 0.0
        deducted_count = 0

        # Subtract windows that sit inside this shape (only for walls)
        if r["label"] in ("Main Wall", "Parapet Wall", "Pillar", "Balcony"):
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
            "confidence": confidence,
        })

    return results