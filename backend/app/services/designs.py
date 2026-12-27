import os

from app.config import UPLOAD_DIR
from app.data.materials import find_material
from app.services.store import get_data, set_data


def load_designs(project_id: str) -> list:
    return get_data(project_id, "designs", [])


def save_designs(project_id: str, designs: list) -> None:
    set_data(project_id, "designs", designs)


def snapshot_assignments(regions: list) -> list:
    """Record the material and colour each saved shape uses, by shape index."""
    return [
        {
            "index": i,
            "label": r["label"],
            "material_id": r.get("material_id"),
            "rate_snapshot": r.get("rate_snapshot"),
            "color": r.get("color"),
        }
        for i, r in enumerate(regions)
    ]


def find_design(project_id: str, design_id: str):
    for d in load_designs(project_id):
        if d["id"] == design_id:
            return d
    return None


def apply_design(regions: list, design: dict) -> list:
    """Copy of the regions with the design's materials and colours applied, matched by shape index."""
    by_index = {a["index"]: a for a in design["assignments"]}
    result = []
    for i, r in enumerate(regions):
        new = dict(r)
        a = by_index.get(i)
        mat_id = a.get("material_id") if a else None
        mat = find_material(mat_id) if mat_id else None
        if a and mat and r["label"] != "Window" and r["label"] in mat["suitable_for"]:
            new["material_id"] = mat_id
            new["rate_snapshot"] = a.get("rate_snapshot")
            new["color"] = a.get("color")
        else:
            new["material_id"] = None
            new["rate_snapshot"] = None
            new["color"] = None
        result.append(new)
    return result


def design_image_path(project_id: str, design_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_design_{design_id}.png")