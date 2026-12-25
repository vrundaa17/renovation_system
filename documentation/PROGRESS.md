# Progress Log

## Stage 1: Setup (done)
- FastAPI backend with `/api/health` endpoint, tested in Swagger.
- React frontend calls the backend and displays the result.
- CORS configured for the frontend origin.


## Stage 2: Image upload and validation (done)
- `POST /api/projects/upload` checks file type (JPG/PNG), size (max 10 MB),
  readability (Pillow), and minimum resolution (400 px).
- Tested in Swagger:
  - Valid house photo: accepted, returns project_id, width, height.
  - .txt or .pdf file: rejected with 400.
  - Image under 400 px: rejected with 400.