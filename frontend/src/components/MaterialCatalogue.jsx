import { useEffect, useState } from "react";
import axios from "axios";
import { CATEGORY_COLORS } from "../utils/theme";

const API = "http://127.0.0.1:8000";

function Catalogue() {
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
  const shown = category === "All" ? materials : materials.filter((m) => m.category === category);

  return (
    <div>
      <div className="chips">
        {categories.map((c) => (
          <button
            key={c}
            className={`chip ${category === c ? "chip-active" : ""}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="catalogue-grid">
        {shown.map((m) => (
          <article key={m.id} className="mat-card">
            <div className="mat-swatch" style={{ background: CATEGORY_COLORS[m.category] || "#64748b" }}>
              {m.category}
            </div>
            <div className="mat-body">
              <h3>{m.name}</h3>
              <p className="muted-small">{m.description}</p>
              <div className="mat-price">
                ₹{m.rate} <span>per {m.unit}</span>
              </div>
              <div className="mat-meta">
                Labour ₹{m.labour_rate} · coverage {m.coverage} per {m.unit} · wastage {m.wastage_pct}%
              </div>
              <div className="chips small">
                {m.suitable_for.map((s) => (
                  <span key={s} className="tag">{s}</span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>

      <p className="muted-small">
        Sample rates for demonstration, not verified market quotations.
      </p>
    </div>
  );
}

export default Catalogue;