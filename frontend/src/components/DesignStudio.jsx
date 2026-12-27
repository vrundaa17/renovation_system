import { useEffect, useState } from "react";
import axios from "axios";
import BeforeAfter from "./BeforeAfter";

const API = "http://127.0.0.1:8000";
const CURRENT = "current";

const inr = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function errorText(err, fallback) {
  const detail = err.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

function DesignStudio({ projectId, onApplied }) {
  const originalSrc = `${API}/api/projects/${projectId}/image`;
  const [designs, setDesigns] = useState([]);
  const [active, setActive] = useState(CURRENT);
  const [name, setName] = useState("");
  const [version, setVersion] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [costs, setCosts] = useState(null);
  const [costError, setCostError] = useState("");
  const [noPreview, setNoPreview] = useState(false);

  const isCurrent = active === CURRENT;
  const activeDesign = designs.find((d) => d.id === active);

  function loadDesigns() {
    axios
      .get(`${API}/api/projects/${projectId}/designs`)
      .then((res) => setDesigns(res.data.designs))
      .catch(() => setMessage("Could not load designs."));
  }

  useEffect(() => {
    loadDesigns();
  }, [projectId]);

  // Costs for whatever is selected. Reloads every time the selection changes.
  useEffect(() => {
    setCosts(null);
    setCostError("");
    setNoPreview(false);
    const url = isCurrent
      ? `${API}/api/projects/${projectId}/costs`
      : `${API}/api/projects/${projectId}/designs/${active}/costs`;
    axios
      .get(url)
      .then((res) => setCosts(res.data))
      .catch((err) => setCostError(errorText(err, "Set the scale to see costs.")));
  }, [projectId, active]);

  const previewSrc = isCurrent
    ? `${API}/api/projects/${projectId}/redesign?v=${version}`
    : `${API}/api/projects/${projectId}/designs/${active}/preview`;

  async function generateCurrent() {
    setBusy(true);
    setMessage("");
    try {
      await axios.post(`${API}/api/projects/${projectId}/redesign`);
      setVersion(Date.now());
      setNoPreview(false);
    } catch (err) {
      setMessage(errorText(err, "Could not generate the preview."));
    } finally {
      setBusy(false);
    }
  }

  async function saveDesign() {
    setBusy(true);
    setMessage("");
    try {
      const res = await axios.post(`${API}/api/projects/${projectId}/designs`, { name });
      setName("");
      loadDesigns();
      setActive(res.data.id);
      setMessage("Design saved.");
    } catch (err) {
      setMessage(errorText(err, "Could not save the design. Save your shapes first."));
    } finally {
      setBusy(false);
    }
  }

  async function applyDesign() {
    const ok = window.confirm(
      `Apply "${activeDesign.name}" to the editor? Unsaved shape changes will be lost.`
    );
    if (!ok) return;
    try {
      await axios.post(`${API}/api/projects/${projectId}/designs/${active}/apply`);
      onApplied();
    } catch (err) {
      setMessage(errorText(err, "Could not apply the design."));
    }
  }

  return (
    <div className="studio">
      <div className="studio-top">
        <div className="chips">
          <button
            className={`chip ${isCurrent ? "chip-active" : ""}`}
            onClick={() => setActive(CURRENT)}
          >
            Current shapes
          </button>
          {designs.map((d) => (
            <button
              key={d.id}
              className={`chip ${active === d.id ? "chip-active" : ""}`}
              onClick={() => setActive(d.id)}
            >
              {d.name}
            </button>
          ))}
        </div>
        <div className="studio-save">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name this design"
            maxLength={60}
          />
          <button className="btn btn-primary" onClick={saveDesign} disabled={busy}>
            Save as design
          </button>
        </div>
      </div>

      <p className="muted-small">
        To change colours or materials, go to Mark &amp; materials, change them, press Save,
        then save them here as a design.
      </p>

      <div className="studio-stage">
        <div className="studio-bar">
          <span className="muted-small">
            {isCurrent ? "Shapes as saved now" : `Design: ${activeDesign?.name || ""}`}
          </span>
          {isCurrent ? (
            <button className="btn btn-primary" onClick={generateCurrent} disabled={busy}>
              {busy ? "Generating…" : "Generate preview"}
            </button>
          ) : (
            <button className="btn" onClick={applyDesign}>Apply to editor</button>
          )}
        </div>

        {noPreview ? (
          <div className="photo-frame">
            <p className="muted">
              {isCurrent
                ? "No preview yet. Press Generate preview."
                : "This design's preview could not be made. Check that the shapes are saved."}
            </p>
          </div>
        ) : (
          <BeforeAfter
            key={`${active}-${version}`}
            beforeSrc={originalSrc}
            afterSrc={previewSrc}
            onAfterError={() => setNoPreview(true)}
          />
        )}
      </div>

      <div className="studio-costs">
        <h3>Costs for {isCurrent ? "these shapes" : "this design"}</h3>
        {costError && <p className="muted-small">{costError}</p>}
        {!costs && !costError && <p className="muted-small">Calculating…</p>}
        {costs?.rows && (
          <>
            <div className="studio-total">
              <span>Grand total</span>
              <b>{inr(costs.grand_total)}</b>
            </div>
            <div className="cost-table">
              {costs.rows.map((r, i) => (
                <div key={i} className="cost-table-row">
                  <span>{r.label}</span>
                  <span>{r.material}</span>
                  <span>{r.final_quantity} {r.unit}</span>
                  <b>{inr(r.total_cost)}</b>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {message && <p className="status">{message}</p>}
    </div>
  );
}

export default DesignStudio;