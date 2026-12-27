import os

UPLOAD_DIR = "uploads"
ALLOWED_TYPES = {"image/jpeg", "image/png"}
MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
MIN_DIMENSION = 400  # pixels
FRONTEND_ORIGIN = "http://localhost:5173"
DEFAULT_NAME = "Untitled project"

REGION_LABELS = [
    "Main Wall", "Balcony", "Pillar", "Parapet Wall",
    "Gate Area", "Window", "Roof Edge",
]

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BACKEND_DIR, "app.db")

os.makedirs(UPLOAD_DIR, exist_ok=True)