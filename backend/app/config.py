import os

UPLOAD_DIR = "uploads"
ALLOWED_TYPES = {"image/jpeg", "image/png"}
MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
MIN_DIMENSION = 400  # pixels
FRONTEND_ORIGIN = "http://localhost:5173"

REGION_LABELS = [
    "Main Wall", "Balcony", "Pillar", "Parapet Wall",
    "Gate Area", "Window", "Roof Edge",
]

os.makedirs(UPLOAD_DIR, exist_ok=True)