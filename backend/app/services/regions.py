from fastapi import HTTPException

from app.config import REGION_LABELS
from app.data.materials import find_material


def prepare_regions(regions) -> list:
    """Check the regions and their material rules. Returns the cleaned list."""
    cleaned = []
    for r in regions:
        if r.label not in REGION_LABELS:
            raise HTTPException(400, f"Unknown region label: {r.label}")
        if len(r.points) < 6 or len(r.points) % 2 != 0:
            raise HTTPException(400, "A region needs at least 3 points (x, y pairs).")


        if r.dimensions:
            if r.label == "Window":
                raise HTTPException(400, "Windows do not take a typed size.")
            for key, value in r.dimensions.items():
                if value <= 0:
                    raise HTTPException(400, f"{key} must be greater than zero.")
                
                
        item = r.model_dump()

        if r.material_id:
            if r.label == "Window":
                raise HTTPException(400, "Windows cannot have a material.")
            material = find_material(r.material_id)
            if not material:
                raise HTTPException(400, f"Unknown material: {r.material_id}")
            if r.label not in material["suitable_for"]:
                raise HTTPException(
                    400, f"{material['name']} is not suitable for {r.label}."
                )
            # Keep the rates from the moment of assignment
            if not r.rate_snapshot:
                item["rate_snapshot"] = {
                    "name": material["name"],
                    "rate": material["rate"],
                    "labour_rate": material["labour_rate"],
                    "coverage": material["coverage"],
                    "wastage_pct": material["wastage_pct"],
                    "unit": material["unit"],
                }
        cleaned.append(item)
    return cleaned