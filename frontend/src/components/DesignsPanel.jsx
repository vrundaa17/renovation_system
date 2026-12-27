import { useEffect, useState } from "react";
import axios from "axios";
import AuthImg from "./AuthImg";

const API = "http://127.0.0.1:8000";

const inr = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function errorText(err, fallback) {
  const detail = err.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

function DesignsPanel({ projectId, onApplied }) {
  const [designs, setDesigns] = useState([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(null); // { id, view, stamp }
  const [costs, setCosts] = useState(null);

  function load() {
    axios
      .get(`${API}/api/projects/${projectId}/designs`)
      .then((res) => setDesigns(res.data.designs))
      .catch(() => setMessage("Could not load designs."));
  }

  useEffect(load, [projectId]);

  async function saveDesign() {
    setBusy(true);
    setMessage("");
    try {
      await axios.post(`${API}/api/projects/${projectId}/designs`, { name });
      setName("");
      setMessage("Design saved.");
      load();
    } catch (err) {
      setMessage(errorText(err, "Could not save the design."));
    } finally {
      setBusy(false);
    }
  }

  function showPreview(id) {
    setCosts(null);
    setOpen({ id, view: "preview", stamp: Date.now() });
  }

  function showCosts(id) {
    setOpen({ id, view: "costs", stamp: Date.now() });
    setCosts(null);
    axios
      .get(`${API}/api/projects/${projectId}/designs/${id}/costs`)
      .then((res) => setCosts(res.data))
      .catch((err) => setCosts({ error: errorText(err, "Could not calculate costs.") }));
  }

  async function applyDesign(d) {
    const ok = window.confirm(
      `Apply "${d.name}" to the editor? Shape changes you have not saved will be lost.`
    );
    if (!ok) return;
    try {
      await axios.post(`${API}/api/projects/${projectId}/designs/${d.id}/apply`);
      setMessage(`Applied "${d.name}".`);
      onApplied();
    } catch (err) {
      setMessage(errorText(err, "Could not apply the design."));
    }
  }

  const openDesign = open && designs.find((d) => d.id === open.id);

  return (
    <div className="designs">
      <div className="designs-head">
        <h3>Design versions</h3>
        <p className="muted-small">
          A design saves which material each shape uses. Save your shapes first, then save the design.
        </p>
      </div>

      <div className="designs-create">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name, e.g. White paint and stone"
          maxLength={60}
        />
        <button className="btn btn-primary" onClick={saveDesign} disabled={busy}>
          Save as design
        </button>
      </div>

      {message && <p className="muted-small">{message}</p>}

      {designs.length === 0 ? (
        <p className="muted-small">No designs yet.</p>
      ) : (
        <div className="design-list">
          {designs.map((d) => (
            <div key={d.id} className="design-card">
              <b>{d.name}</b>
              <span className="muted-small">
                {d.assignments.filter((a) => a.material_id).length} shapes with materials
              </span>
              <div className="design-actions">
                <button className="btn btn-small" onClick={() => showPreview(d.id)}>Preview</button>
                <button className="btn btn-small" onClick={() => showCosts(d.id)}>Costs</button>
                <button className="btn btn-small btn-primary" onClick={() => applyDesign(d)}>
                  Apply to editor
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {openDesign && open.view === "preview" && (
        <div className="design-result">
          <div className="muted-small">Preview: {openDesign.name}</div>
          <AuthImg
            src={`${API}/api/projects/${projectId}/designs/${open.id}/preview?v=${open.stamp}`}
            alt={`Preview of ${openDesign.name}`}
          />
        </div>
      )}

      {openDesign && open.view === "costs" && (
        <div className="design-result">
          <div className="muted-small">Costs: {openDesign.name}</div>
          {!costs && <p className="muted-small">Calculating…</p>}
          {costs?.error && <div className="alert alert-error">{costs.error}</div>}
          {costs?.rows && (
            <>
              <p><b>Grand total: {inr(costs.grand_total)}</b></p>
              {costs.rows.map((r, i) => (
                <div key={i} className="muted-small">
                  {r.label} · {r.material} · {r.final_quantity} {r.unit} · {inr(r.total_cost)}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default DesignsPanel;