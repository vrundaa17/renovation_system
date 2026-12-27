import { useEffect, useState } from "react";
import axios from "axios";
import { LABEL_COLORS } from "../utils/theme";

const API = "http://127.0.0.1:8000";

const inr = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

function errorText(err, fallback) {
  const detail = err.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

function Total({ label, value, strong }) {
  return (
    <div className={`total ${strong ? "total-strong" : ""}`}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function CostSummary({ projectId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState({});

  function load() {
    axios
      .get(`${API}/api/projects/${projectId}/costs`)
      .then((res) => setData(res.data))
      .catch((err) => setError(errorText(err, "Could not load costs.")));
  }

  useEffect(load, [projectId]);

  function setDraft(index, field, value) {
    setDrafts((prev) => ({ ...prev, [index]: { ...prev[index], [field]: value } }));
  }

  async function saveRates(row) {
    const d = drafts[row.index] || {};
    try {
      await axios.put(`${API}/api/projects/${projectId}/regions/${row.index}/rates`, {
        rate: Number(d.rate ?? row.rate),
        labour_rate: Number(d.labour_rate ?? row.labour_rate),
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[row.index];
        return next;
      });
      setError("");
      load();
    } catch (err) {
      setError(errorText(err, "Could not save rates."));
    }
  }

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <p className="muted">Loading costs…</p>;
  if (data.rows.length === 0) {
    return <p className="muted">No costs yet. Assign a material to a shape first.</p>;
  }

  const materialTotal = data.rows.reduce((sum, r) => sum + r.material_cost, 0);
  const labourTotal = data.rows.reduce((sum, r) => sum + r.labour_cost, 0);

  return (
    <div>
      <div className="totals">
        <Total label="Grand total" value={inr(data.grand_total)} strong />
        <Total label="Materials" value={inr(materialTotal)} />
        <Total label="Labour" value={inr(labourTotal)} />
      </div>

      <div className="cost-list">
        {data.rows.map((row) => {
          const d = drafts[row.index] || {};
          const changed = d.rate !== undefined || d.labour_rate !== undefined;
          return (
            <div key={row.index} className="cost-row">
              <div className="cost-row-head">
                <span className="dot" style={{ background: LABEL_COLORS[row.label] }} />
                <b>{row.label}</b>
                <span className="muted-small">
                  {row.material} · {row.final_quantity} {row.unit}
                </span>
                <span className="cost-total">{inr(row.total_cost)}</span>
              </div>
              <div className="cost-row-body">
                <label className="field-inline">
                  Material ₹
                  <input
                    type="number"
                    min="0"
                    value={d.rate ?? row.rate}
                    onChange={(e) => setDraft(row.index, "rate", e.target.value)}
                  />
                </label>
                <label className="field-inline">
                  Labour ₹
                  <input
                    type="number"
                    min="0"
                    value={d.labour_rate ?? row.labour_rate}
                    onChange={(e) => setDraft(row.index, "labour_rate", e.target.value)}
                  />
                </label>
                <span className="muted-small">
                  Material {inr(row.material_cost)} · Labour {inr(row.labour_cost)}
                </span>
                <button
                  className="btn btn-primary btn-small"
                  disabled={!changed}
                  onClick={() => saveRates(row)}
                >
                  Save rates
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="muted-small">
        Sample rates. A change here affects only this shape in this project, not the catalogue.
      </p>
    </div>
  );
}

export default CostSummary;