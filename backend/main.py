from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import glob,json,os, uuid
from fastapi.responses import FileResponse
from typing import List
from pydantic import BaseModel
from io import BytesIO
from PIL import Image

UPLOAD_DIR = "uploads"
ALLOWED_TYPES = {"image/jpeg", "image/png"}
MAX_SIZE_BYTES = 10 * 1024 * 1024
MIN_DIMENSION = 400

os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}


#img upload route
@app.post("/api/projects/upload")
async def upload_image(file: UploadFile = File(...)):
    """Upload an image [jpg or png format] 
    Checks file type, size, readable, dimensions.
    Returns project_id, width, height, message (status msg)
    """
    
    #check file type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, "Only JPG and PNG files are allowed.")
    
    
    #check file size
    data = await file.read()
    if len(data) > MAX_SIZE_BYTES:
        raise HTTPException(400, "File is larger than 10 MB.")
    
    
    #img is read or not
    try:
        Image.open(BytesIO(data)).verify()
        img = Image.open(BytesIO(data))
    except Exception:
        raise HTTPException(400, "The file is corrupted or is not an image.")


    #dimension
    width, height = img.size
    if width < MIN_DIMENSION or height < MIN_DIMENSION:
        raise HTTPException(
            400,
            f"Image resolution is too low ({width}x{height}). "
            f"Use at least {MIN_DIMENSION}x{MIN_DIMENSION} pixels.",
        )
        
        
    #save
    project_id = str(uuid.uuid4())
    ext = ".png" if img.format == "PNG" else ".jpg"
    path = os.path.join(UPLOAD_DIR, f"{project_id}{ext}")
    with open(path, "wb") as f:
        f.write(data)

    
    return {
        "project_id": project_id,
        "width": width,
        "height": height,
        "message": "Image uploaded successfully.",
    }
    
    
    
@app.get("/api/projects/{project_id}/image")
def get_image(project_id: str):
    """Return the uploaded house photo for a project."""
    try:
        uuid.UUID(project_id)
    except ValueError:
        raise HTTPException(400, "Invalid project ID.")

    matches = glob.glob(os.path.join(UPLOAD_DIR, f"{project_id}.*"))
    if not matches:
        raise HTTPException(404, "Project image not found.")
    return FileResponse(matches[0])





REGION_LABELS = [
    "Main Wall", "Balcony", "Pillar", "Parapet Wall",
    "Gate Area", "Window", "Roof Edge",
]


class Region(BaseModel):
    label: str
    points: List[float]


class RegionsIn(BaseModel):
    regions: List[Region]


def _check_project(project_id: str):
    """Raise an error if the project ID is invalid or has no uploaded image."""
    try:
        uuid.UUID(project_id)
    except ValueError:
        raise HTTPException(400, "Invalid project ID.")
    if not glob.glob(os.path.join(UPLOAD_DIR, f"{project_id}.*")):
        raise HTTPException(404, "Project not found.")


def _regions_file(project_id: str) -> str:
    return os.path.join(UPLOAD_DIR, f"{project_id}_regions.json")


@app.post("/api/projects/{project_id}/regions")
def save_regions(project_id: str, body: RegionsIn):
    """Save the labelled building regions for a project (replaces the old set)."""
    _check_project(project_id)

    for r in body.regions:
        if r.label not in REGION_LABELS:
            raise HTTPException(400, f"Unknown region label: {r.label}")
        if len(r.points) < 6 or len(r.points) % 2 != 0:
            raise HTTPException(400, "A region needs at least 3 points (x, y pairs).")

    with open(_regions_file(project_id), "w") as f:
        json.dump([r.model_dump() for r in body.regions], f)

    return {"message": "Regions saved.", "count": len(body.regions)}


@app.get("/api/projects/{project_id}/regions")
def get_regions(project_id: str):
    """Return the saved regions for a project"""
    _check_project(project_id)

    path = _regions_file(project_id)
    if not os.path.exists(path):
        return {"regions": []}
    with open(path) as f:
        return {"regions": json.load(f)}
    
@app.get("/api/projects/{project_id}")
def get_project(project_id: str):
    """Return the basic info for a project"""
    _check_project(project_id)
    path = glob.glob(os.path.join(UPLOAD_DIR, f"{project_id}.*"))[0]
    with Image.open(path) as img:
        width, height = img.size
    return {"project_id": project_id, "width": width, "height": height}