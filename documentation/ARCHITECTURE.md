# Architecture

## Overview

The system has two parts that talk over HTTP.

- **Frontend** (React, Vite, Konva): what the user sees and clicks.
- **Backend** (FastAPI, Python): checks input, stores project data, and calculates
  measurements, quantities, costs, previews and the PDF report.

Project records are stored in SQLite (`backend/app.db`). Photos, previews and
reports are stored as files in `backend/uploads/`.

## Diagram

```
┌────────────────────────────────┐         HTTP / JSON         ┌──────────────────────────────────┐
│ Frontend (React + Vite)        │ ◀─────────────────────────▶ │ Backend (FastAPI)                │
│                                │   sign-in, projects,        │                                  │
│  Sign-in and dashboard         │   shapes, scale, designs,   │  routes/                         │
│  Project page                  │   costs, preview, report    │    auth.py, projects.py          │
│   · Mark & materials           │                             │                                  │
│     (PhotoCanvas, ShapePanel)  │                             │  services/                       │
│   · Preview & designs          │                             │    auth, images, regions, scale, │
│     (DesignStudio, slider)     │                             │    measurements, quantities,     │
│   · Costs                      │                             │    costs, designs, redesign,     │
│   · Report                     │                             │    report, projects, store       │
│                                │                             │                                  │
│  Browser storage: sign-in token│                             │  data/materials.py (catalogue)   │
└────────────────────────────────┘                             └────────────────┬─────────────────┘
                                                                                │
                                              ┌─────────────────────────────────┴───────────────┐
                                              ▼                                                 ▼
                              ┌──────────────────────────────┐         ┌───────────────────────────────┐
                              │ SQLite database (app.db)     │         │ Files (uploads/)              │
                              │  users, sessions, projects,  │         │  <id>.jpg / .png   photo      │
                              │  project data (shapes,       │         │  <id>_redesign.png preview    │
                              │  scale, designs, rates)      │         │  <id>_design_<d>.png          │
                              └──────────────────────────────┘         │  <id>_report.pdf   report     │
                                                                       └───────────────────────────────┘

AI components: none in this version. Segmentation is manual (user clicks), and the
preview is a colour overlay (OpenCV). Planned as future work: a pretrained
segmentation model (SAM) for suggested outlines.
```

## Backend layers

| Layer | Folder | Responsibility |
|---|---|---|
| Routes | `app/routes/` | Receive requests, check the signed-in user, return responses. No calculations. |
| Services | `app/services/` | Rules: validation, scale, areas, quantities, costs, designs, drawing, PDF. |
| Data | `app/data/` | Fixed values, such as the material catalogue. |
| Schemas | `app/schemas.py` | The shape of each request body. |
| Config | `app/config.py` | Limits and settings (file size, minimum resolution, origins, paths). |
| Database | `app/db.py` | SQLite tables and connection. Imports older JSON files on first start. |

Keeping the rules in services means the API, the app and the PDF report all use the
same calculation, so the numbers agree.

## Frontend structure

| Part | Files | Responsibility |
|---|---|---|
| Shell | `App.jsx`, `TopNav.jsx`, `SignIn.jsx` | Sign-in, navigation between dashboard, project and settings |
| Dashboard | `Dashboard.jsx`, `MaterialCatalogue.jsx`, `UploadImage.jsx` | Projects, upload, catalogue |
| Editor | `RegionEditor.jsx`, `PhotoCanvas.jsx`, `ShapePanel.jsx`, `DimensionInputs.jsx` | Drawing, selecting, labelling, colour, sizes, scale |
| Results | `DesignStudio.jsx`, `BeforeAfter.jsx`, `CostSummary.jsx` | Designs, preview slider, costs, rate editing |
| Shared | `utils/auth.js`, `utils/useAuthedImage.js`, `utils/theme.js`, `utils/basis.js`, `styles/app.css` | Sign-in token, image loading, colours, styling |

## Key decisions

- **SQLite for project data, files for images.** Project records are small and
  structured, so they suit a database. Photos and generated images are large, so they
  stay as files.
- **Scale is per photo.** Each photo's reference is a different size in pixels, so it
  is saved with the project.
- **Rate snapshots.** Each shape keeps the rates it had when a material was assigned,
  so catalogue changes do not alter a saved estimate.
- **Calculations on the server.** The browser displays and edits values. The report
  and the screen therefore match.
- **Owner on every project route.** Each project belongs to one account. Routes check
  the owner and return 404 for other users' projects, so the frontend is not the only
  protection.
- **Designs are saved snapshots.** A design stores the material and colour of each
  shape. Its preview is built once and kept, so reopening it is quick.
- **Confidence labels.** Every area states how it was obtained: User measured,
  Reference-based or Assumption-based