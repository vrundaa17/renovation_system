import { useEffect, useState } from "react";
import { Line, Circle } from "react-konva";
import axios from "axios";
import PhotoCanvas from "./PhotoCanvas";
import ShapePanel from "./ShapePanel";
import { LABELS, LABEL_COLORS } from "../utils/theme";

const API = "http://127.0.0.1:8000";
const REFERENCES = ["Door", "Window", "Wall"];
const DEFAULTS = { Door: 3, Window: 3, Wall: 20 };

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

function errorText(err, fallback) {
  const detail = err.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

function RegionEditor({ projectId, width, height, scale, onScaleSaved, scaleRequest, reloadKey }) {
  const imageUrl = `${API}/api/projects/${projectId}/image`;

  const [mode, setMode] = useState("draw");
  const [points, setPoints] = useState([]);
  const [regions, setRegions] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [label, setLabel] = useState(LABELS[0]);
  const [selected, setSelected] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [scaleClicks, setScaleClicks] = useState([]);
  const [reference, setReference] = useState("Door");
  const [knownWidth, setKnownWidth] = useState(3);
  const [useDefault, setUseDefault] = useState(false);
  const [status, setStatus] = useState("");

  const shownWidth = useDefault ? DEFAULTS[reference] : knownWidth;

  useEffect(() => {
    axios
      .get(`${API}/api/projects/${projectId}/regions`)
      .then((res) => setRegions(res.data.regions))
      .catch(() => setStatus("Could not load saved shapes."));
    axios
      .get(`${API}/api/materials`)
      .then((res) => setMaterials(res.data.materials))
      .catch(() => setStatus("Could not load materials."));
  }, [projectId]);

  function loadMeasurements() {
    axios
      .get(`${API}/api/projects/${projectId}/measurements`)
      .then((res) => setMeasurements(res.data.measurements))
      .catch(() => setMeasurements([]));
  }

  useEffect(() => {
    loadMeasurements();
  }, [projectId, scale, reloadKey]);

  useEffect(() => {
    if (scaleRequest) setMode("scale");
  }, [scaleRequest]);

  function updateRegions(change) {
    setRegions((prev) => change(prev));
    setDirty(true);
  }

  function handleStageClick(x, y) {
    if (mode === "scale") {
      if (scaleClicks.length < 4) setScaleClicks([...scaleClicks, x, y]);
      return;
    }
    if (mode === "select") {
      setSelected(null);
      return;
    }
    setPoints([...points, x, y]);
  }

  function finishShape() {
    if (points.length < 6) {
      setStatus("Click at least 3 points to make a shape.");
      return;
    }
    const newIndex = regions.length;
    updateRegions((prev) => [...prev, { label, points }]);
    setSelected(newIndex);
    setPoints([]);
    setStatus("");
  }

  function undoPoint() {
    setPoints(points.slice(0, -2));
  }

  function clearDrawing() {
    setPoints([]);
  }

  function deleteRegion(i) {
    updateRegions((prev) => prev.filter((_, j) => j !== i));
    setSelected(null);
  }

  function changeLabel(i, newLabel) {
    const current = regions[i];
    const mat = materials.find((m) => m.id === current.material_id);
    const dropsMaterial = mat && !mat.suitable_for.includes(newLabel);
    updateRegions((prev) =>
      prev.map((r, j) => {
        if (j !== i) return r;
        return dropsMaterial
          ? { ...r, label: newLabel, material_id: null, rate_snapshot: null }
          : { ...r, label: newLabel };
      })
    );
    if (dropsMaterial) {
      setStatus(`${mat.name} was removed because it does not suit ${newLabel}.`);
    }
  }

  function changeMaterial(i, materialId) {
    const mat = materials.find((m) => m.id === materialId);
    updateRegions((prev) =>
      prev.map((r, j) => {
        if (j !== i) return r;
        return mat
          ? { ...r, material_id: mat.id, rate_snapshot: snapshotOf(mat) }
          : { ...r, material_id: null, rate_snapshot: null };
      })
    );
  }

  function changeDimensions(i, dimensions) {
    updateRegions((prev) => prev.map((r, j) => (j === i ? { ...r, dimensions } : r)));
  }
  function changeColour(i, hex) {
    updateRegions((prev) => prev.map((r, j) => (j === i ? { ...r, color: hex } : r)));
  }

  function movePoint(i, p, x, y, s) {
    updateRegions((prev) =>
      prev.map((r, j) => {
        if (j !== i) return r;
        const pts = [...r.points];
        pts[p * 2] = x / s;
        pts[p * 2 + 1] = y / s;
        return { ...r, points: pts };
      })
    );
  }

  async function saveShapes() {
    try {
      await axios.post(`${API}/api/projects/${projectId}/regions`, { regions });
      setDirty(false);
      setStatus("Saved.");
      loadMeasurements();
    } catch (err) {
      setStatus(errorText(err, "Save failed."));
    }
  }

  async function saveScale() {
    if (scaleClicks.length !== 4) {
      setStatus("Click the two edges of the reference on the photo first.");
      return;
    }
    try {
      const res = await axios.post(`${API}/api/projects/${projectId}/scale`, {
        x1: scaleClicks[0],
        y1: scaleClicks[1],
        x2: scaleClicks[2],
        y2: scaleClicks[3],
        known_width_ft: Number(shownWidth),
        reference,
        is_default: useDefault,
      });
      onScaleSaved(res.data);
      setScaleClicks([]);
      setStatus("Scale saved.");
    } catch (err) {
      setStatus(errorText(err, "Could not save the scale."));
    }
  }

  const scalePanel = (
    <div>
      <div className="panel-title">Set the scale</div>
      <p className="muted-small">
        Click the two edges of something with a known width, such as the front door,
        then enter its width.
      </p>

      <div className="scale-steps">
        <span className={scaleClicks.length >= 2 ? "done" : ""}>1 · left edge</span>
        <span className={scaleClicks.length === 4 ? "done" : ""}>2 · right edge</span>
        <span>3 · save</span>
      </div>

      <label className="field">
        Reference
        <select value={reference} onChange={(e) => setReference(e.target.value)}>
          {REFERENCES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </label>

      <label className="field">
        Real width (ft)
        <input
          type="number"
          step="0.1"
          min="0.1"
          value={shownWidth}
          disabled={useDefault}
          onChange={(e) => setKnownWidth(e.target.value)}
          style={{ width: 100 }}
        />
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={useDefault}
          onChange={(e) => setUseDefault(e.target.checked)}
        />
        I don't know this (use default)
      </label>

      <div className="btn-row">
        <button className="btn" onClick={() => setScaleClicks([])} disabled={scaleClicks.length === 0}>
          Start again
        </button>
        <button className="btn btn-primary" onClick={saveScale}>Save scale</button>
      </div>
    </div>
  );

  return (
    <div>
      <div className="editor-bar">
        <div className="segmented">
          <button
            className={`seg ${mode !== "scale" ? "seg-active" : ""}`}
            onClick={() => setMode(mode === "scale" ? "draw" : mode)}
          >
            Shapes
          </button>
          <button
            className={`seg ${mode === "scale" ? "seg-active" : ""}`}
            onClick={() => setMode("scale")}
          >
            Scale
          </button>
        </div>

        {mode !== "scale" && (
          <div className="draw-tools">
            <div className="tool-switch">
              <button
                className={`tool ${mode === "draw" ? "tool-active" : ""}`}
                onClick={() => setMode("draw")}
                title="Click to add corners"
              >
                ✏ Draw
              </button>
              <button
                className={`tool ${mode === "select" ? "tool-active" : ""}`}
                onClick={() => setMode("select")}
                title="Click a shape to select it"
              >
                ↖ Select
              </button>
            </div>

            {mode === "draw" && (
              <>
                <select value={label} onChange={(e) => setLabel(e.target.value)} title="Label for the next shape">
                  {LABELS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
                <button className="btn" onClick={undoPoint} disabled={points.length === 0}>Undo</button>
                <button className="btn" onClick={finishShape} disabled={points.length < 6}>Finish shape</button>
                <button className="btn btn-ghost" onClick={clearDrawing} disabled={points.length === 0}>Clear</button>
              </>
            )}
          </div>
        )}

        <div className="editor-save">
          {dirty && <span className="pill-unsaved">Unsaved changes</span>}
          <button className="btn btn-primary" onClick={saveShapes} disabled={!dirty}>Save</button>
        </div>
      </div>

      <div className="workspace">
        <PhotoCanvas imageUrl={imageUrl} width={width} height={height} onStageClick={handleStageClick}>
          {(s) => (
            <>
              {regions.map((r, i) => (
                <Line
                  key={`line-${i}`}
                  points={r.points.map((v) => v * s)}
                  closed
                  fill={`${r.color || LABEL_COLORS[r.label]}55`}
                  stroke={selected === i ? LABEL_COLORS[r.label] : "rgba(15, 23, 42, 0.55)"}
                  strokeWidth={selected === i ? 3 : 1}
                  onClick={(e) => {
                    if (mode === "select") {
                      e.cancelBubble = true;
                      setSelected(i);
                    }
                  }}
                />
              ))}

              {mode === "select" && selected !== null && regions[selected] &&
                Array.from({ length: regions[selected].points.length / 2 }, (_, p) => (
                  <Circle
                    key={`handle-${p}`}
                    x={regions[selected].points[p * 2] * s}
                    y={regions[selected].points[p * 2 + 1] * s}
                    radius={4}
                    fill="white"
                    stroke="#0f172a"
                    strokeWidth={1}
                    draggable
                    onClick={(e) => { e.cancelBubble = true; }}
                    onDragMove={(e) => movePoint(selected, p, e.target.x(), e.target.y(), s)}
                  />
                ))}

              {points.length > 0 && (
                <Line points={points.map((v) => v * s)} stroke="#ef4444" strokeWidth={2} />
              )}

              {mode === "scale" &&
                Array.from({ length: scaleClicks.length / 2 }, (_, p) => (
                  <Circle
                    key={`sc-${p}`}
                    x={scaleClicks[p * 2] * s}
                    y={scaleClicks[p * 2 + 1] * s}
                    radius={5}
                    fill="#f59e0b"
                  />
                ))}
              {mode === "scale" && scaleClicks.length === 4 && (
                <Line points={scaleClicks.map((v) => v * s)} stroke="#f59e0b" strokeWidth={3} />
              )}
            </>
          )}
        </PhotoCanvas>

        <aside className="side-panel">
          {mode === "scale" ? (
            scalePanel
          ) : (
            <ShapePanel
              regions={regions}
              selected={selected}
              onSelect={setSelected}
              measurements={measurements}
              materials={materials}
              drawing={points.length > 0}
              onLabel={changeLabel}
              onMaterial={changeMaterial}
              onDimensions={changeDimensions}
              onColour={changeColour}
              onDelete={deleteRegion}
            />
          )}
        </aside>
      </div>

      {status && <p className="status">{status}</p>}
    </div>
  );
}

export default RegionEditor;