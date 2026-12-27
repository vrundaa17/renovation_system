# Exterior Renovation System

A web app that helps homeowners plan an exterior renovation before construction starts.
Upload a house photo, mark the walls and details, choose materials, compare the
redesign with the original, and get area, quantity and cost estimates, plus a PDF
report to take to a contractor.

Built as an AI Engineer Intern assignment (E2M Solutions).

**Demo video:** 

## 1. Problem

Homeowners can't easily picture a renovation, don't know which materials suit their
building, and get inconsistent quotes because areas and wastage are estimated by hand.
This tool gives a transparent, editable first estimate from a single photograph.

## 2. Features

- Sign-up and sign-in. Each project belongs to one account and is private.
- Upload a JPG or PNG photo, with checks for type, size, readability and resolution.
- Mark regions by clicking points on the photo. Select a shape to edit its corners,
  label, material and size.
- Material catalogue, with suitable regions for each material.
- Assign a material to each shape. Windows are never painted or clad.
- Redesign preview with a before/after slider. Windows stay original.
- Design versions: save several material combinations, and preview or cost each one.
- Set a scale from a reference (door, window or wall), with a confidence label.
- Area per shape, with windows subtracted from walls.
- Quantities with coverage, coats (paint) and wastage.
- Material and labour costs, editable per shape, with a grand total and category totals.
- Save, reopen, rename and delete projects.
- Five-page PDF report.

## 3. Technology stack

| Layer | Tools |
|---|---|
| Frontend | React (Vite), Konva (react-konva), Axios, use-image, plain CSS |
| Backend | Python, FastAPI, Pydantic |
| Image processing | Pillow, OpenCV, NumPy |
| Storage | SQLite (project data), files (photos, previews, reports) |
| Report | ReportLab |

## 4. Architecture

See `documentation/ARCHITECTURE.md`.

In short: the React app talks to the FastAPI backend over HTTP. The backend stores
project records in SQLite and photos and generated files in `backend/uploads/`. Every
project route checks that the signed-in user owns the project.

## 5. Workflow

Sign in → upload → mark shapes → assign materials → set the scale → preview (and
compare) → save designs → costs → report.

See `documentation/WORKFLOW.md`.

## 6. Installation

Requirements: Python 3.10 or later, Node.js 18 or later.

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install fastapi uvicorn pillow opencv-python numpy reportlab python-multipart
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000`. Interactive docs: `http://127.0.0.1:8000/docs`.
The database file `backend/app.db` is created automatically on first start.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Register an account, then upload a photo.

## 7. Using the app

1. **Sign up** with an email and a password of at least 8 characters.
2. **Upload** a clear daytime photo of the front of a house (JPG or PNG, at least 400 px wide).
3. **Mark & materials:** choose a label, click the corners of a part of the house, press
   Finish shape. Select a shape to edit its corners, change its material, or enter its
   real size.
4. **Set the scale:** click the two edges of something with a known width (for example
   the front door), enter its width, and save. Areas and costs need this step.
5. **Preview:** compare the original and the redesign with the slider. Save the current
   choices as a design, then preview, cost or apply other designs.
6. **Costs:** review each shape's cost and edit its rates if needed.
7. **Report:** download the five-page PDF.

## 8. API summary

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check the server |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | The signed-in user |
| POST | `/api/projects/upload` | Upload and validate a photo |
| GET | `/api/projects` | List your projects |
| GET | `/api/projects/{id}` | Project image size |
| PUT | `/api/projects/{id}/name` | Rename a project |
| DELETE | `/api/projects/{id}` | Delete a project and its files |
| GET | `/api/projects/{id}/image` | Original photo |
| POST / GET | `/api/projects/{id}/regions` | Save or load shapes, labels and materials |
| PUT | `/api/projects/{id}/regions/{index}/rates` | Change rates for one shape |
| POST / GET | `/api/projects/{id}/scale` | Save or load the scale |
| POST / GET | `/api/projects/{id}/redesign` | Generate or fetch the preview |
| GET | `/api/projects/{id}/measurements` | Area per shape |
| GET | `/api/projects/{id}/quantities` | Material quantities |
| GET | `/api/projects/{id}/costs` | Costs and grand total |
| GET / POST | `/api/projects/{id}/designs` | List or save design versions |
| POST | `/api/projects/{id}/designs/{design_id}/apply` | Apply a design to the editor |
| GET | `/api/projects/{id}/designs/{design_id}/preview` | Preview for one design |
| GET | `/api/projects/{id}/designs/{design_id}/costs` | Costs for one design |
| GET | `/api/projects/{id}/report` | PDF report |
| GET | `/api/materials` | Material catalogue |

Every project route requires a signed-in user and returns 404 for projects the user
does not own.

## 9. Area estimation method

1. The user clicks two points on a reference (door, window or wall) and types its real width.
2. Scale = real width ÷ pixel width, giving feet per pixel.
3. Each shape's pixel area (shoelace formula) is multiplied by the scale squared.
4. Windows whose centre lies inside a wall are subtracted from the wall's area.
5. A typed size replaces the drawn outline. Pillars use 2 × (width + depth) × height.
   Walls use width × height. Railings use the typed length.

## 10. Quantity and cost method

- Paint: area × coats ÷ coverage, plus wastage, rounded up to whole litres.
- Square-foot materials: area ÷ coverage, plus wastage.
- Railings: length plus wastage, priced per running foot.
- Material cost = quantity × material rate.
- Labour: area × labour rate for square-foot materials, litres × labour rate for paint.
- Each shape keeps the rates saved with it, so catalogue changes do not alter a saved estimate.

## 11. AI integration

This version uses **no AI models**. Shapes are drawn by hand, and the preview is a
colour overlay made with OpenCV, which is a visual approximation.

Planned as optional future work: a pretrained segmentation model (SAM) to suggest an
outline from one click, and an image-to-image model for a more realistic preview.
The guide treats both as advanced enhancements. Manual drawing meets the requirements
without them.

## 12. Assumptions and limitations

See `documentation/LIMITATIONS.md`. The main points: one photograph is a flat view, so
angled walls are measured with error; the scale comes from one reference; rates are
sample values; paint is rounded up to whole litres; tile counts are not calculated.

## 13. Testing

See `sample_data/TESTING.md` for the test results, the photos used, and the bugs found
and fixed. Some tests are still pending, and they are marked as such.

## 14. Sample data

`sample_data/` holds the three test photos and the testing record. The photos are from
Unsplash, used for testing only. Photographers are credited in the testing record.

## 15. Future work

- AI-assisted outlines (SAM) and a more realistic redesign (image-to-image).
- Perspective correction for angled photos.
- Tile counts from a tile size, and railing posts and fixings.
- Compare several designs side by side in one report.
- Change the rate of every shape of one material at once.
- Hosted deployment with a production database and file storage.
- Password reset and profile settings (the top-bar profile is a placeholder).

## Project structure

```
renovation_system/
├── backend/
│   ├── main.py
│   └── app/
│       ├── config.py, db.py, schemas.py
│       ├── data/          material catalogue
│       ├── routes/        auth and project endpoints
│       └── services/      auth, images, regions, scale, measurements, quantities,
│                          costs, designs, redesign, report, projects, store
├── frontend/
│   └── src/
│       ├── components/    dashboard, editor, preview, costs, sign-in
│       ├── utils/         auth, theme, image loading
│       └── styles/
├── documentation/         architecture, workflow, limitations, plan, progress
├── sample_data/           test photos and testing record
└── README.md
```


## Author

Vrunda Parekh · AI Engineer Intern assignment