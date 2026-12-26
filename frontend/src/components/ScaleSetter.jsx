import { useEffect, useState } from "react";
import { Stage, Layer, Image as KonvaImage, Line, Circle } from "react-konva";
import useImage from "use-image";
import axios from "axios";

const API = "http://127.0.0.1:8000";
const MAX_WIDTH = 800;

const REFERENCES = ["Door", "Window", "Wall"];
const DEFAULTS = { Door: 3, Window: 3, Wall: 20 }; // feet, placeholders only

function ScaleSetter({ projectId, width, height }) {
  const [image] = useImage(`${API}/api/projects/${projectId}/image`);
  const [clicks, setClicks] = useState([]);
  const [reference, setReference] = useState("Door");
  const [knownWidth, setKnownWidth] = useState(3);
  const [useDefault, setUseDefault] = useState(false);
  const [saved, setSaved] = useState(null);
  const [status, setStatus] = useState("");

  const s = Math.min(1, MAX_WIDTH / width);
  const stageWidth = width * s;
  const stageHeight = height * s;

  // When "I don't know this" is ticked, the default for the chosen reference is used
  const shownWidth = useDefault ? DEFAULTS[reference] : knownWidth;

  useEffect(() => {
    axios
      .get(`${API}/api/projects/${projectId}/scale`)
      .then((res) => setSaved(res.data))
      .catch(() => setStatus("Could not load the saved scale."));
  }, [projectId]);

  function handleClick(e) {
    if (clicks.length >= 4) return;
    const pos = e.target.getStage().getPointerPosition();
    setClicks([...clicks, pos.x / s, pos.y / s]);
  }

  async function saveScale() {
    if (clicks.length !== 4) {
      setStatus("Click the two edges of the reference first.");
      return;
    }
    try {
      const res = await axios.post(`${API}/api/projects/${projectId}/scale`, {
        x1: clicks[0], y1: clicks[1], x2: clicks[2], y2: clicks[3],
        known_width_ft: Number(shownWidth),
        reference,
        is_default: useDefault,
      });
      setSaved(res.data);
      setStatus("Scale saved.");
    } catch (err) {
      setStatus(err.response?.data?.detail || "Could not save the scale.");
    }
  }

  const pts = clicks.map((v) => v * s);

  return (
    <div>
      <p>
        Each photo needs its own scale, because the reference's size in pixels
        changes with every photo.
      </p>
      <p>
        1. Choose what you are clicking on. 2. Click its <b>left edge</b>, then its{" "}
        <b>right edge</b>. 3. Type its real width in feet, or tick "I don't know this".
        4. Press <b>Save scale</b>.
      </p>

      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
        <label>
          Reference:{" "}
          <select value={reference} onChange={(e) => setReference(e.target.value)}>
            {REFERENCES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>

        <label>
          Real width (ft):{" "}
          <input
            type="number"
            step="0.1"
            min="0.1"
            value={shownWidth}
            disabled={useDefault}
            onChange={(e) => setKnownWidth(e.target.value)}
            style={{ width: 80 }}
          />
        </label>

        <label>
          <input
            type="checkbox"
            checked={useDefault}
            onChange={(e) => setUseDefault(e.target.checked)}
          />{" "}
          I don't know this (use default)
        </label>

        <button onClick={() => setClicks([])} disabled={clicks.length === 0}>Start again</button>
        <button onClick={saveScale}>Save scale</button>
      </div>

      <div style={{ overflow: "auto", maxHeight: 600, border: "1px solid #ccc" }}>
        <Stage width={stageWidth} height={stageHeight} onClick={handleClick}>
          <Layer>
            <KonvaImage image={image} width={stageWidth} height={stageHeight} />
            {clicks.length === 4 && <Line points={pts} stroke="red" strokeWidth={2} />}
            {clicks.length >= 2 && <Circle x={pts[0]} y={pts[1]} radius={4} fill="red" />}
            {clicks.length === 4 && <Circle x={pts[2]} y={pts[3]} radius={4} fill="red" />}
          </Layer>
        </Stage>
      </div>

      <p>Clicks placed: {clicks.length / 2} of 2</p>

      {saved?.ft_per_px && (
        <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 12 }}>
          <p style={{ margin: "0 0 4px" }}>Reference: {saved.reference}</p>
          <p style={{ margin: "0 0 4px" }}>
            Scale: 1 pixel = {saved.ft_per_px.toFixed(4)} ft (width {saved.known_width_ft} ft)
          </p>
          <p style={{ margin: 0 }}>
            Confidence: <b>{saved.confidence || "Not recorded (saved before this update)"}</b>
          </p>
        </div>
      )}

      {status && <p>{status}</p>}
    </div>
  );
}

export default ScaleSetter;