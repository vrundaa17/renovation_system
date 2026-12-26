import { useEffect, useState } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000";

function MaterialCatalogue() {
  const [materials, setMaterials] = useState([]);
  const [category, setCategory] = useState("All");
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get(`${API}/api/materials`)
      .then((res) => setMaterials(res.data.materials))
      .catch(() => setError("Could not load materials. Is the backend running?"));
  }, []);

  const categories = ["All", ...new Set(materials.map((m) => m.category))];
  const shown = category === "All"
    ? materials
    : materials.filter((m) => m.category === category);

  return (
    <div>
      <h2>Material catalogue</h2>
      <p style={{ color: "#666" }}>
        Rates are sample values for demonstration, not verified market quotations.
      </p>

      <label>
        Category:{" "}
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 12 }}>
        {shown.map((m) => (
          <div
            key={m.id}
            style={{ border: "1px solid #ccc", borderRadius: 8, padding: 12, width: 220 }}
          >
            <h3 style={{ margin: "0 0 6px" }}>{m.name}</h3>
            <p style={{ margin: "0 0 6px" }}>{m.description}</p>
            <p style={{ margin: "0 0 4px" }}>Category: {m.category}</p>
            <p style={{ margin: "0 0 4px" }}>Rate: ₹{m.rate} per {m.unit}</p>
            <p style={{ margin: "0 0 4px" }}>Labour: ₹{m.labour_rate} per {m.unit}</p>
            <p style={{ margin: "0 0 4px" }}>Coverage: {m.coverage} per {m.unit}</p>
            <p style={{ margin: 0 }}>Wastage: {m.wastage_pct}%</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MaterialCatalogue;