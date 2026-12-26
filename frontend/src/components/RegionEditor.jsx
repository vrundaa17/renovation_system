import { useEffect, useState } from "react";
import { Stage, Layer, Image as KonvaImage, Line, Circle } from "react-konva";
import useImage from "use-image";
import axios from "axios";

const API = "http://127.0.0.1:8000";
const MAX_WIDTH = 800;
const HANDLE_RADIUS = 4; // screen pixels, stays the same at any zoom

const LABELS = [
  "Main Wall", "Balcony", "Pillar", "Parapet Wall",
  "Gate Area", "Window", "Roof Edge",
];

const COLORS = {
  "Main Wall": "rgba(0, 120, 255, 0.3)",
  "Balcony": "rgba(0, 180, 120, 0.3)",
  "Pillar": "rgba(255, 160, 0, 0.3)",
  "Parapet Wall": "rgba(160, 0, 255, 0.3)",
  "Gate Area": "rgba(255, 220, 0, 0.3)",
  "Window": "rgba(255, 0, 0, 0.3)",
  "Roof Edge": "rgba(120, 120, 120, 0.3)",
};

function snapshotOf(m) {
  return {
    name: m.name,
    rate: m.rate,
    labour_rate: m.labour_rate,
    coverage: m.coverage,
    wastage_pct: m.wastage_pct,
    unit: m.unit,
  };
}

function RegionEditor({ projectId, width, height }) {
  const [image] = useImage(`${API}/api/projects/${projectId}/image`);
  const [points, setPoints] = useState([]);       // shape being drawn
  const [regions, setRegions] = useState([]);     // saved or finished shapes
  const [materials, setMaterials] = useState([]); // catalogue
  const [label, setLabel] = useState(LABELS[0]);  // label for the next shape
  const [selected, setSelected] = useState(null); // index of shape being edited
  const [zoom, setZoom] = useState(1);
  const [status, setStatus] = useState("");

  // s = screen pixels per original image pixel
  const fit = Math.min(1, MAX_WIDTH / width);
  const s = fit * zoom;
  const stageWidth = width * s;
  const stageHeight = height * s;

  useEffect(() => {
    axios
      .get(`${API}/api/projects/${projectId}/regions`)
      .then((res) => setRegions(res.data.regions))
      .catch(() => setStatus("Could not load saved regions."));
    axios
      .get(`${API}/api/materials`)
      .then((res) => setMaterials(res.data.materials))
      .catch(() => setStatus("Could not load materials."));
  }, [projectId]);

  function materialsFor(regionLabel) {
    return materials.filter((m) => m.suitable_for.includes(regionLabel));
  }

  function handleClick(e) {
    const pos = e.target.getStage().getPointerPosition();
    setPoints([...points, pos.x / s, pos.y / s]);
  }

  function finishShape() {
    if (points.length < 6) {
      alert("Click at least 3 points to make a shape.");
      return;
    }
    setRegions([...regions, { label, points }]);
    setPoints([]);
    setStatus("");
  }

  function undoPoint() {
    setPoints(points.slice(0, -2));
  }

  function clearDrawing() {
    setPoints([]);
  }

  function deleteRegion(index) {
    setRegions(regions.filter((_, i) => i !== index));
    if (selected === index) setSelected(null);
  }

  function changeLabel(index, newLabel) {
    setRegions(
      regions.map((r, i) => {
        if (i !== index) return r;
        // Drop the material if the new label does not suit it
        const mat = materials.find((m) => m.id === r.material_id);
        const stillSuitable = mat && mat.suitable_for.includes(newLabel);
        return stillSuitable
          ? { ...r, label: newLabel }
          : { ...r, label: newLabel, material_id: null, rate_snapshot: null };
      })
    );
  }

  function changeMaterial(index, materialId) {
    const mat = materials.find((m) => m.id === materialId);
    setRegions(
      regions.map((r, i) => {
        if (i !== index) return r;
        return mat
          ? { ...r, material_id: mat.id, rate_snapshot: snapshotOf(mat) }
          : { ...r, material_id: null, rate_snapshot: null };
      })
    );
  }

  function movePoint(regionIndex, pointIndex, screenX, screenY) {
    setRegions((prev) =>
      prev.map((r, i) => {
        if (i !== regionIndex) return r;
        const pts = [...r.points];
        pts[pointIndex * 2] = screenX / s;
        pts[pointIndex * 2 + 1] = screenY / s;
        return { ...r, points: pts };
      })
    );
  }

  async function saveRegions() {
    try {
      await axios.post(`${API}/api/projects/${projectId}/regions`, { regions });
      setStatus("Regions saved.");
    } catch (err) {
      setStatus(err.response?.data?.detail || "Save failed.");
    }
  }

  return (
    <div>
      <p>
        1. Pick a label. 2. Click points around that part of the house.
        3. Press <b>Finish shape</b>. 4. Press <b>Edit</b> on a shape in the list
        to drag its corners. 5. Choose a material for the shape. 6. Press <b>Save regions</b>.
      </p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <select value={label} onChange={(e) => setLabel(e.target.value)}>
          {LABELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <button onClick={undoPoint} disabled={points.length === 0}>Undo point</button>
        <button onClick={finishShape} disabled={points.length < 6}>Finish shape</button>
        <button onClick={clearDrawing} disabled={points.length === 0}>Clear drawing</button>
        <button onClick={saveRegions}>Save regions</button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "center" }}>
        <button onClick={() => setZoom((z) => Math.min(4, z + 0.5))}>Zoom in +</button>
        <button onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>Zoom out -</button>
        <button onClick={() => setZoom(1)}>Reset zoom</button>
        <span>Zoom: {Math.round(zoom * 100)}%</span>
      </div>

      <div style={{ overflow: "auto", maxHeight: 600, border: "1px solid #ccc" }}>
        <Stage width={stageWidth} height={stageHeight} onClick={handleClick}>
          <Layer>
            <KonvaImage image={image} width={stageWidth} height={stageHeight} />

            {regions.map((r, i) => (
              <Line
                key={`line-${i}`}
                points={r.points.map((v) => v * s)}
                closed
                fill={COLORS[r.label]}
                stroke={selected === i ? "black" : "rgba(0,0,0,0.5)"}
                strokeWidth={selected === i ? 2 : 1}
              />
            ))}

            {/* Corner handles, only for the shape being edited */}
            {selected !== null && regions[selected] &&
              Array.from({ length: regions[selected].points.length / 2 }, (_, p) => (
                <Circle
                  key={`handle-${p}`}
                  x={regions[selected].points[p * 2] * s}
                  y={regions[selected].points[p * 2 + 1] * s}
                  radius={HANDLE_RADIUS}
                  fill="white"
                  stroke="black"
                  strokeWidth={1}
                  draggable
                  onClick={(e) => { e.cancelBubble = true; }}
                  onDragMove={(e) => movePoint(selected, p, e.target.x(), e.target.y())}
                />
              ))}

            {points.length > 0 && (
              <Line
                points={points.map((v) => v * s)}
                stroke="red"
                strokeWidth={2}
              />
            )}
          </Layer>
        </Stage>
      </div>

      <h3>Shapes ({regions.length})</h3>
      {regions.length === 0 && <p>No shapes yet.</p>}
      <ul style={{ paddingLeft: 0, listStyle: "none" }}>
        {regions.map((r, i) => (
          <li key={i} style={{ marginBottom: 12 }}>
            <div>
              <select value={r.label} onChange={(e) => changeLabel(i, e.target.value)}>
                {LABELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>{" "}
              <button onClick={() => setSelected(selected === i ? null : i)}>
                {selected === i ? "Done editing" : "Edit"}
              </button>{" "}
              <button onClick={() => deleteRegion(i)}>Delete</button>
            </div>

            <div style={{ marginLeft: 8, marginTop: 4 }}>
              {r.label === "Window" ? (
                <span style={{ color: "#666" }}>Windows are not painted or clad.</span>
              ) : (
                <>
                  Material:{" "}
                  <select
                    value={r.material_id || ""}
                    onChange={(e) => changeMaterial(i, e.target.value)}
                  >
                    <option value="">None</option>
                    {materialsFor(r.label).map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                  {r.rate_snapshot && (
                    <span style={{ marginLeft: 8 }}>
                      ₹{r.rate_snapshot.rate} per {r.rate_snapshot.unit}
                    </span>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {status && <p>{status}</p>}
    </div>
  );
}

export default RegionEditor;