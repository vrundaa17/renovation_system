import json
import os

from fastapi import APIRouter, File, UploadFile, HTTPException
from fastapi.responses import FileResponse
from PIL import Image

from app.schemas import RegionsIn, ScaleIn, RatesIn
from app.services.redesign import generate_redesign, redesign_path, load_regions
from app.services.images import save_uploaded_image
from app.services.regions import prepare_regions
from app.services.storage import check_project_id, find_project_image, regions_file
from app.services.scale import compute_scale, load_scale, scale_file
from app.services.measurements import compute_measurements
from app.services.quantities import compute_quantities
from app.services.costs import compute_costs

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    """
    Upload a house exterior photo (JPG or PNG).

    Checks the file type, size (max 10 MB), that it is a readable image,
    and that it is at least 400x400 pixels. Saves the image and returns
    a project_id with the image width, height and a status message.
    """
    data = await file.read()
    return save_uploaded_image(data, file.content_type)


@router.get("/{project_id}")
def get_project(project_id: str):
    """Return the basic info for a project (its image size)."""
    path = find_project_image(project_id)
    with Image.open(path) as img:
        width, height = img.size
    return {"project_id": project_id, "width": width, "height": height}


@router.get("/{project_id}/image")
def get_image(project_id: str):
    """Return the uploaded house photo for a project."""
    return FileResponse(find_project_image(project_id))


@router.post("/{project_id}/regions")
def save_regions(project_id: str, body: RegionsIn):
    """Save the labelled regions and material assignments (replaces the old set)."""
    find_project_image(project_id)  # checks the project exists
    cleaned = prepare_regions(body.regions)
    with open(regions_file(project_id), "w") as f:
        json.dump(cleaned, f)
    return {"message": "Regions saved.", "count": len(cleaned)}


@router.get("/{project_id}/regions")
def get_regions(project_id: str):
    """Return the saved regions for a project (empty list if none yet)."""
    find_project_image(project_id)
    path = regions_file(project_id)
    
    if not os.path.exists(path):
        return {"regions": []}
    with open(path) as f:
        return {"regions": json.load(f)}
    
    
# ------------------------------------------------------------------------------------------------------------------
    
@router.post("/{project_id}/redesign")
def make_redesign(project_id: str):
    """Generate the redesigned preview from the saved regions and materials."""
    original = find_project_image(project_id)
    regions = load_regions(project_id)
    if not regions:
        raise HTTPException(400, "Save at least one region with a material first.")
    generate_redesign(project_id, original, regions)
    return {"message": "Preview generated.", "redesign_url": f"/api/projects/{project_id}/redesign"}


@router.get("/{project_id}/redesign")
def get_redesign(project_id: str):
    """Return the generated redesigned image."""
    find_project_image(project_id)
    path = redesign_path(project_id)
    if not os.path.exists(path):
        raise HTTPException(404, "No preview yet. Generate it first.")
    return FileResponse(path)



# ------------------------------------------------------------------------------------------------------------------
@router.post("/{project_id}/scale")
def save_scale(project_id: str, body: ScaleIn):
    """Save the scale: two clicked points on a reference object of known width."""
    find_project_image(project_id)
    if body.known_width_ft <= 0:
        raise HTTPException(400, "Real width must be greater than zero.")
    try:
        scale = compute_scale(
            body.x1, body.y1, body.x2, body.y2,
            body.known_width_ft, body.reference, body.is_default,
        )
    except Exception as e:
        raise HTTPException(400, str(e))
    with open(scale_file(project_id), "w") as f:
        json.dump(scale, f)
    return scale


@router.get("/{project_id}/scale")
def get_scale(project_id: str):
    """Return the saved scale, or null if none is set yet."""
    find_project_image(project_id)
    return load_scale(project_id) or {"scale": None}


# ------------------------------------------------------------------------------------------------------------------

@router.get("/{project_id}/measurements")
def get_measurements(project_id: str):
    """Area of each shape in square feet, with windows removed from walls."""
    find_project_image(project_id)
    
    scale = load_scale(project_id)
    if scale is None:
        raise HTTPException(400, "Set the scale first.")
    
    
    regions = load_regions(project_id)
    return {"measurements": compute_measurements(regions, scale)}


@router.get("/{project_id}/quantities")
def get_quantities(project_id: str, coats: int = 2):
    """Material quantities for each shape, with wastage. Coats apply to paint."""
    find_project_image(project_id)
    if coats < 1 or coats > 4:
        raise HTTPException(400, "Coats must be between 1 and 4.")
    scale = load_scale(project_id)
    if scale is None:
        raise HTTPException(400, "Set the scale first.")
    regions = load_regions(project_id)
    measurements = compute_measurements(regions, scale)
    return {"quantities": compute_quantities(measurements, regions, coats)}



@router.get("/{project_id}/costs")
def get_costs(project_id: str, coats: int = 2):
    """Material and labour cost for each shape, with the grand total."""
    find_project_image(project_id)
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
def update_rates(project_id: str, region_index: int, body: RatesIn):
    """Change the material and labour rate for one shape in this project only."""
    find_project_image(project_id)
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

    with open(regions_file(project_id), "w") as f:
        json.dump(regions, f)

    return {"message": "Rates updated.", "region_index": region_index}