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
- Frontend upload screen (components/UploadImage.jsx): file picker, preview,
  success and error messages from the backend.



## Stage 3: Region selection (done)
- Shapes are drawn by clicking points on the photo.
- Each shape has a label and can be changed after drawing.
- Corners can be edited and Zoom in, zoom out and reset vuttons for usability.
- Shapes are saved and loaded per project (`POST` and `GET /api/projects/{id}/regions`).
- Projects are reopened by ID in the URL (`?project=ID`). Project listing [pending]
