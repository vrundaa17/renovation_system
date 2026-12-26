from app.data.materials import find_material


def compute_costs(quantities: list, regions: list) -> dict:
    """Material and labour cost per shape, plus the grand total."""
    rows = []

    for q in quantities:
        region = regions[q["index"]]
        mat = find_material(region["material_id"])
        # Use the rates saved with the shape (guide 9.2), not today's catalogue
        snap = region.get("rate_snapshot") or {}
        rate = snap.get("rate", 0)
        labour_rate = snap.get("labour_rate", 0)

        material_cost = q["final_quantity"] * rate

        if q["unit"] == "sq ft":
            labour_base = q["net_area_sqft"]   # area-based labour
        else:
            labour_base = q["final_quantity"]  # per-litre labour for paint
        labour_cost = labour_base * labour_rate

        rows.append({
            "index": q["index"],
            "label": q["label"],
            "material": q["material"],
            "category": mat["category"] if mat else "",
            "final_quantity": q["final_quantity"],
            "unit": q["unit"],
            "rate": rate,
            "material_cost": round(material_cost, 2),
            "labour_rate": labour_rate,
            "labour_cost": round(labour_cost, 2),
            "total_cost": round(material_cost + labour_cost, 2),
        })

    grand_total = round(sum(r["total_cost"] for r in rows), 2)
    return {"rows": rows, "grand_total": grand_total}