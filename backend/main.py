from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import os
import uuid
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