from fastapi import APIRouter, HTTPException

from app.data.materials import MATERIALS, find_material

router = APIRouter(prefix="/api/materials", tags=["materials"])


@router.get("")
def list_materials():
    """Return the full material catalogue."""
    return {"materials": MATERIALS}


@router.get("/{material_id}")
def get_material(material_id: str):
    """Return one material from the catalogue."""
    material = find_material(material_id)
    if not material:
        raise HTTPException(404, "Material not found.")
    return material