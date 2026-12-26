import json
import os

from fastapi import APIRouter, File, UploadFile, HTTPException
from fastapi.responses import FileResponse
from PIL import Image

from app.schemas import RegionsIn, ScaleIn
from app.services.redesign import generate_redesign, redesign_path, load_regions
from app.services.images import save_uploaded_image
from app.services.regions import prepare_regions
from app.services.storage import check_project_id, find_project_image, regions_file
from app.services.scale import compute_scale, load_scale, scale_file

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