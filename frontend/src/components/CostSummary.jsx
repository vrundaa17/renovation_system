import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000";

function CostSummary({ projectId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState({}); // edited rates, not yet saved

  function load() {
    axios
      .get(`${API}/api/projects/${projectId}/costs`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || "Could not load costs."));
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
      setError(err.response?.data?.detail || "Could not save rates.");
    }
  }

  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!data) return <p>Loading costs...</p>;
  if (data.rows.length === 0) {
    return <p>No costs yet. Assign a material to a shape first.</p>;
  }

  const cell = { border: "1px solid #ccc", padding: 6, textAlign: "left" };

  return (
    <div>
      <p style={{ color: "#666" }}>
        Rates are sample values. Change a rate for one shape, then press Save rates.
        Only that shape changes.
      </p>

      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th style={cell}>Shape</th>
            <th style={cell}>Material</th>
            <th style={cell}>Quantity</th>
            <th style={cell}>Material rate (₹)</th>
            <th style={cell}>Labour rate (₹)</th>
            <th style={cell}>Material cost</th>
            <th style={cell}>Labour cost</th>
            <th style={cell}>Total</th>
            <th style={cell}></th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => {
            const d = drafts[row.index] || {};
            const changed = d.rate !== undefined || d.labour_rate !== undefined;
            return (
              <tr key={row.index}>
                <td style={cell}>{row.label}</td>
                <td style={cell}>{row.material}</td>
                <td style={cell}>{row.final_quantity} {row.unit}</td>
                <td style={cell}>
                  <input
                    type="number"
                    min="0"
                    value={d.rate ?? row.rate}
                    onChange={(e) => setDraft(row.index, "rate", e.target.value)}
                    style={{ width: 90 }}
                  />
                </td>
                <td style={cell}>
                  <input
                    type="number"
                    min="0"
                    value={d.labour_rate ?? row.labour_rate}
                    onChange={(e) => setDraft(row.index, "labour_rate", e.target.value)}
                    style={{ width: 90 }}
                  />
                </td>
                <td style={cell}>₹{row.material_cost}</td>
                <td style={cell}>₹{row.labour_cost}</td>
                <td style={cell}>₹{row.total_cost}</td>
                <td style={cell}>
                  <button onClick={() => saveRates(row)} disabled={!changed}>
                    Save rates
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3>Grand total: ₹{data.grand_total}</h3>
    </div>
  );
}

export default CostSummary;