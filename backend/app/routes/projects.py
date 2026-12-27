import os
import uuid
from datetime import datetime

from fastapi import APIRouter, File, HTTPException, UploadFile, Depends
from fastapi.responses import FileResponse
from PIL import Image

from app.config import DEFAULT_NAME
from app.schemas import RegionsIn, ScaleIn, RatesIn, NameIn, DesignIn
from app.services.images import save_uploaded_image
from app.services.regions import prepare_regions
from app.services.storage import find_project_image
from app.services.scale import compute_scale, load_scale
from app.services.redesign import generate_redesign, redesign_path, load_regions
from app.services.measurements import compute_measurements
from app.services.quantities import compute_quantities
from app.services.costs import compute_costs
from app.services.report import build_report
from app.services.projects import save_meta, list_projects, delete_project, owner_of
from app.services.designs import (
load_designs, save_designs, snapshot_assignments,
    find_design, apply_design, design_image_path,
)
from app.services.store import set_data
from app.routes.auth import current_user

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _owned(project_id: str, user: dict):
    """Return the project's image path if this user owns it. Otherwise 404."""
    if owner_of(project_id) != user["id"]:
        raise HTTPException(404, "Project not found.")
    return find_project_image(project_id)

def _design_or_404(project_id: str, design_id: str, user: dict):
    _owned(project_id, user)
    design = find_design(project_id, design_id)
    if not design:
        raise HTTPException(404, "Design not found.")
    return design


@router.post("/upload")
async def upload_image(file: UploadFile = File(...), user=Depends(current_user)):
    """
    Upload a house exterior photo (JPG or PNG).

    Checks the file type, size (max 10 MB), that it is a readable image,
    and that it is at least 400x400 pixels. Saves the image and returns
    a project_id with the image width, height and a status message.
    """
    data = await file.read()
    result = save_uploaded_image(data, file.content_type)
    save_meta(result["project_id"], DEFAULT_NAME, user["id"])
    return result


@router.get("")
def get_projects(user=Depends(current_user)):
    return {"projects": list_projects(user["id"])}


@router.get("/{project_id}")
def get_project(project_id: str,  user=Depends(current_user)):
    """Return the basic info for a project (its image size)."""
    path = _owned(project_id, user)
    with Image.open(path) as img:
        width, height = img.size
    return {"project_id": project_id, "width": width, "height": height}


@router.put("/{project_id}/name")
def rename_project(project_id: str, body: NameIn,  user=Depends(current_user)):
    """Give a project a name (1 to 80 characters)."""
    _owned(project_id, user)
    name = body.name.strip()
    if not name or len(name) > 80:
        raise HTTPException(400, "Name must be between 1 and 80 characters.")
    save_meta(project_id, name)
    return {"project_id": project_id, "name": name}

@router.delete("/{project_id}")
def remove_project(project_id: str,  user=Depends(current_user)):
    """Delete a project, its photo, its data and its generated files."""
    _owned(project_id, user)
    delete_project(project_id)
    return {"message": "Project deleted."}


@router.get("/{project_id}/image")
def get_image(project_id: str , user=Depends(current_user) ):
    """Return the uploaded house photo for a project."""
    return FileResponse(_owned(project_id, user))


@router.post("/{project_id}/regions")
def save_regions(project_id: str, body: RegionsIn,  user=Depends(current_user)):
    """Save the labelled regions and material assignments (replaces the old set)."""
    _owned(project_id, user)
    cleaned = prepare_regions(body.regions)
    set_data(project_id, "regions", cleaned)
    return {"message": "Regions saved.", "count": len(cleaned)}


@router.get("/{project_id}/regions")
def get_regions(project_id: str, user=Depends(current_user)):
    """Return the saved regions for a project (empty list if none yet)."""
    _owned(project_id, user)
    return {"regions": load_regions(project_id)}


@router.post("/{project_id}/scale")
def save_scale(project_id: str, body: ScaleIn, user=Depends(current_user)):
    """Save the scale: two clicked points on a reference object of known width."""
    _owned(project_id, user)
    if body.known_width_ft <= 0:
        raise HTTPException(400, "Real width must be greater than zero.")
    try:
        scale = compute_scale(
            body.x1, body.y1, body.x2, body.y2,
            body.known_width_ft, body.reference, body.is_default,
        )
    except ValueError as e:
        raise HTTPException(400, str(e))
    set_data(project_id, "scale", scale)
    return scale


@router.get("/{project_id}/scale",)
def get_scale(project_id: str,user=Depends(current_user)):
    """Return the saved scale, or null if none is set yet."""
    _owned(project_id, user)
    return load_scale(project_id) or {"scale": None}


@router.get("/{project_id}/measurements")
def get_measurements(project_id: str, user=Depends(current_user)):
    """Area of each shape in square feet, with windows removed from walls."""
    _owned(project_id, user)
    scale = load_scale(project_id)
    if scale is None:
        raise HTTPException(400, "Set the scale first.")
    regions = load_regions(project_id)
    return {"measurements": compute_measurements(regions, scale)}


@router.get("/{project_id}/quantities")
def get_quantities(project_id: str, coats: int = 2, user=Depends(current_user)):
    """Material quantities for each shape, with wastage. Coats apply to paint."""
    _owned(project_id, user)
    if coats < 1 or coats > 4:
        raise HTTPException(400, "Coats must be between 1 and 4.")
    scale = load_scale(project_id)
    if scale is None:
        raise HTTPException(400, "Set the scale first.")
    regions = load_regions(project_id)
    measurements = compute_measurements(regions, scale)
    return {"quantities": compute_quantities(measurements, regions, coats)}


@router.get("/{project_id}/costs")
def get_costs(project_id: str, coats: int = 2, user=Depends(current_user)):
    """Material and labour cost for each shape, with the grand total."""
    _owned(project_id, user)
    if coats < 1 or coats > 4:
        raise HTTPException(400, "Coats must be between 1 and 4.")
    scale = load_scale(project_id)
    if scale is None:
        raise HTTPException(400, "Set the scale first.")
    regions = load_regions(project_id)
    measurements = compute_measurements(regions, scale)
    quantities = compute_quantities(measurements, regions, coats)
    return compute_costs(quantities, regions)


@router.put("/{project_id}/regions/{region_index}/rates")
def update_rates(project_id: str, region_index: int, body: RatesIn, user=Depends(current_user)):
    """Change the material and labour rate for one shape in this project only."""
    _owned(project_id, user)
    if body.rate < 0 or body.labour_rate < 0:
        raise HTTPException(400, "Rates cannot be negative.")

    regions = load_regions(project_id)
    if region_index < 0 or region_index >= len(regions):
        raise HTTPException(404, "Shape not found.")

    region = regions[region_index]
    if not region.get("material_id"):
        raise HTTPException(400, "This shape has no material, so it has no rates.")

    snap = dict(region.get("rate_snapshot") or {})
    snap["rate"] = body.rate
    snap["labour_rate"] = body.labour_rate
    region["rate_snapshot"] = snap
    set_data(project_id, "regions", regions)
    return {"message": "Rates updated.", "region_index": region_index}


@router.post("/{project_id}/redesign")
def make_redesign(project_id: str, user=Depends(current_user)):
    """Generate the redesigned preview from the saved regions and materials."""
    original = _owned(project_id, user)
    regions = load_regions(project_id)
    if not regions:
        raise HTTPException(400, "Save at least one region with a material first.")
    generate_redesign(project_id, original, regions)
    return {"message": "Preview generated.", "redesign_url": f"/api/projects/{project_id}/redesign"}


@router.get("/{project_id}/redesign")
def get_redesign(project_id: str, user=Depends(current_user)):
    """Return the generated redesigned image."""
    _owned(project_id, user)
    path = redesign_path(project_id)
    if not os.path.exists(path):
        raise HTTPException(404, "No preview yet. Generate it first.")
    return FileResponse(path)


@router.get("/{project_id}/report")
def get_report(project_id: str, user=Depends(current_user)):
    """Generate and download the full 5-page PDF report."""
    original = _owned(project_id, user)
    scale = load_scale(project_id)
    if scale is None:
        raise HTTPException(400, "Set the scale before creating the report.")
    regions = load_regions(project_id)
    if not regions:
        raise HTTPException(400, "Draw and save at least one shape first.")

    measurements = compute_measurements(regions, scale)
    quantities = compute_quantities(measurements, regions)
    costs = compute_costs(quantities, regions)

    redesign = redesign_path(project_id)
    data = {
        "original": original,
        "redesign": redesign if os.path.exists(redesign) else None,
        "scale": scale,
        "regions": regions,
        "measurements": measurements,
        "quantities": quantities,
        "costs": costs,
    }
    path = build_report(project_id, data)
    return FileResponse(
        path,
        media_type="application/pdf",
        filename=f"report-{project_id[:8]}.pdf",
    )


@router.get("/{project_id}/designs")
def list_designs(project_id: str, user=Depends(current_user)):
    """All design versions for a project."""
    _owned(project_id, user)
    return {"designs": load_designs(project_id)}


@router.post("/{project_id}/designs")
def create_design(project_id: str, body: DesignIn, user=Depends(current_user)):
    """Save the current material choices as a new design version."""
    _owned(project_id, user)
    regions = load_regions(project_id)
    if not regions:
        raise HTTPException(400, "Save the shapes first. A design copies the saved choices.")

    designs = load_designs(project_id)
    design = {
        "id": uuid.uuid4().hex[:8],
        "name": body.name.strip() or f"Design {len(designs) + 1}",
        "created": datetime.now().isoformat(timespec="seconds"),
        "assignments": snapshot_assignments(regions),
    }
    designs.append(design)
    save_designs(project_id, designs)
    return design


@router.post("/{project_id}/designs/{design_id}/apply")
def apply_design_to_editor(project_id: str, design_id: str, user=Depends(current_user)):
    design = _design_or_404(project_id, design_id, user)
    regions = load_regions(project_id)
    if not regions:
        raise HTTPException(400, "This project has no saved shapes.")
    updated = apply_design(regions, design)
    set_data(project_id, "regions", updated)
    return {"message": f"Applied '{design['name']}'.", "count": len(updated)}


@router.get("/{project_id}/designs/{design_id}/preview")
def design_preview(project_id: str, design_id: str, user=Depends(current_user)):
    """Redesign image for one design. Built once, then served from disk."""
    design = _design_or_404(project_id, design_id, user)
    out = design_image_path(project_id, design_id)
    if not os.path.exists(out):
        original = _owned(project_id, user)
        regions = apply_design(load_regions(project_id), design)
        generate_redesign(project_id, original, regions, out_path=out)
    return FileResponse(out)



@router.get("/{project_id}/designs/{design_id}/costs")
def design_costs(project_id: str, design_id: str, coats: int = 2, user=Depends(current_user)):
    design = _design_or_404(project_id, design_id, user)
    scale = load_scale(project_id)
    if scale is None:
        raise HTTPException(400, "Set the scale first.")
    regions = apply_design(load_regions(project_id), design)
    measurements = compute_measurements(regions, scale)
    quantities = compute_quantities(measurements, regions, coats)
    return compute_costs(quantities, regions)



