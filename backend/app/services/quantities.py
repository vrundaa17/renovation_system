import math

from app.data.materials import find_material

DEFAULT_COATS = 2


def compute_quantities(measurements: list, regions: list, coats: int = DEFAULT_COATS) -> list:
    """Material quantity for each shape with a material, using its net area."""
    results = []

    for m, r in zip(measurements, regions):
        material_id = r.get("material_id")
        if not material_id or r["label"] == "Window":
            continue

        mat = find_material(material_id)
        if not mat:
            continue 

        area = m["net_area_sqft"]
        wastage = mat["wastage_pct"] / 100


        if mat["unit"] == "running ft":
            # Railings: the typed length, plus wastage (guide 12.4)
            length = m.get("length_ft")
            if not length:
                continue 
            base = length
            final = round(base * (1 + wastage), 1)
            coats_used = None
            
        elif mat["unit"] == "litre":
            # Paint: area × coats ÷ coverage, then add wastage, round up to whole litres
            base = area * coats / mat["coverage"]
            final = math.ceil(base * (1 + wastage))
            coats_used = coats
            
        else:
            # Sq ft materials: area ÷ coverage, then add wastage
            base = area / mat["coverage"]
            final = round(base * (1 + wastage), 1)
            coats_used = None

        results.append({
            "index": m["index"],
            "label": r["label"],
            "material": mat["name"],
            "unit": mat["unit"],
            "net_area_sqft": m["net_area_sqft"],
            "length_ft": m.get("length_ft"),
            "coats": coats_used,
            "base_quantity": round(base, 2),
            "wastage_pct": mat["wastage_pct"],
            "final_quantity": final,
        })

    return results