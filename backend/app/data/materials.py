# Sample catalogue. Rates are demonstration values, not market quotations.
MATERIALS = [
    {
        "id": "paint", "name": "Exterior Paint", "category": "Paint",
        "description": "Weatherproof exterior paint", "unit": "litre",
        "coverage": 100, "rate": 350, "labour_rate": 20, "wastage_pct": 10,
        "suitable_for": ["Main Wall", "Parapet Wall", "Pillar", "Balcony"],
    },
    {
        "id": "stone", "name": "Stone Cladding", "category": "Cladding",
        "description": "Natural or manufactured stone", "unit": "sq ft",
        "coverage": 1, "rate": 180, "labour_rate": 50, "wastage_pct": 10,
        "suitable_for": ["Main Wall", "Balcony", "Pillar"],
    },
    {
        "id": "tiles", "name": "Wall Tiles", "category": "Cladding",
        "description": "Exterior wall tiles", "unit": "sq ft",
        "coverage": 1, "rate": 120, "labour_rate": 30, "wastage_pct": 10,
        "suitable_for": ["Main Wall", "Parapet Wall", "Pillar", "Balcony"],
    },
    {
        "id": "texture", "name": "Texture Finish", "category": "Finish",
        "description": "Textured exterior finish", "unit": "sq ft",
        "coverage": 1, "rate": 90, "labour_rate": 20, "wastage_pct": 10,
        "suitable_for": ["Main Wall", "Parapet Wall", "Pillar", "Balcony"],
    },
    {
        "id": "glass_railing", "name": "Glass Railing", "category": "Railing",
        "description": "Tempered glass railing", "unit": "running ft",
        "coverage": 1, "rate": 1200, "labour_rate": 100, "wastage_pct": 5,
        "suitable_for": ["Balcony"],
    },
    {
        "id": "metal_railing", "name": "Metal Railing", "category": "Railing",
        "description": "Metal railing", "unit": "running ft",
        "coverage": 1, "rate": 700, "labour_rate": 50, "wastage_pct": 5,
        "suitable_for": ["Balcony", "Gate Area"],
    },
    {
        "id": "panels", "name": "Decorative Panels", "category": "Panels",
        "description": "Exterior decorative panels", "unit": "sq ft",
        "coverage": 1, "rate": 250, "labour_rate": 40, "wastage_pct": 10,
        "suitable_for": ["Main Wall", "Parapet Wall", "Gate Area"],
    },
]


def find_material(material_id: str):
    for m in MATERIALS:
        if m["id"] == material_id:
            return m
    return None