import DimensionInputs from "./DimensionInputs";
import { basisClass } from "../utils/basis";
import { LABELS, LABEL_COLORS, MATERIAL_DEFAULT_HEX } from "../utils/theme";

function Stat({ label, value }) {
  return (
    <div className="stat-tile">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function ShapePanel({
  regions, selected, onSelect, measurements, materials,
  drawing, onLabel, onMaterial, onDimensions, onColour, onDelete,
}) {
  if (regions.length === 0) {
    return (
      <div className="empty-panel">
        <div className="empty-icon">▢</div>
        <p><b>No shapes yet</b></p>
        <p className="muted-small">
          Pick a label above, then click the corners of a wall, window or balcony on the photo.
        </p>
      </div>
    );
  }

  const r = selected !== null ? regions[selected] : null;
  const m = selected !== null ? measurements.find((x) => x.index === selected) : null;
  const isWindow = r?.label === "Window";
  const isRailing = r?.rate_snapshot?.unit === "running ft";
  const options = r ? materials.filter((mat) => mat.suitable_for.includes(r.label)) : [];

  return (
    <div>
      <div className="shape-list">
        {regions.map((s, i) => {
          const a = measurements.find((x) => x.index === i);
          return (
            <button
              key={i}
              className={`shape-row ${selected === i ? "shape-row-active" : ""}`}
              onClick={() => onSelect(i)}
            >
              <span className="dot" style={{ background: s.color || LABEL_COLORS[s.label] }} />
              <span className="shape-row-name">{s.label}</span>
              <span className="shape-row-meta">
                {s.label === "Window" ? "Not painted" : s.rate_snapshot?.name || "No material"}
              </span>
              {a && <span className="shape-row-area">{a.net_area_sqft} sq ft</span>}
            </button>
          );
        })}
      </div>

      {drawing && <p className="hint">Press Finish shape to add the outline you are drawing.</p>}

      {!r && <p className="muted-small">Select a shape to see and edit its details.</p>}

      {r && (
        <div className="shape-detail">
          <div className="detail-head">
            <select value={r.label} onChange={(e) => onLabel(selected, e.target.value)}>
              {LABELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <button className="btn btn-small btn-danger" onClick={() => onDelete(selected)}>
              Delete
            </button>
          </div>

          {!isWindow && (
            <label className="field">
              Material
              <select value={r.material_id || ""} onChange={(e) => onMaterial(selected, e.target.value)}>
                <option value="">None</option>
                {options.map((mat) => (
                  <option key={mat.id} value={mat.id}>{mat.name}</option>
                ))}
              </select>
              {r.rate_snapshot && (
                <span className="muted-small">
                  ₹{r.rate_snapshot.rate} per {r.rate_snapshot.unit}
                </span>
              )}
            </label>
          )}

          {!isWindow && r.material_id && (
            <div className="field-inline colour-row">
              Colour
              <input
                type="color"
                value={r.color || MATERIAL_DEFAULT_HEX[r.material_id] || "#cccccc"}
                onChange={(e) => onColour(selected, e.target.value)}
              />
              {r.color && (
                <button className="btn btn-small btn-ghost" onClick={() => onColour(selected, null)}>
                  Use default
                </button>
              )}
            </div>
          )}

          {!isWindow && (
            <DimensionInputs region={r} onChange={(d) => onDimensions(selected, d)} />
          )}

          {m && (
            <>
              <div className="stat-grid">
                <Stat
                  label={isRailing ? "Length" : "Net area"}
                  value={isRailing ? `${m.length_ft ?? "-"} ft` : `${m.net_area_sqft} sq ft`}
                />
                {m.windows_removed > 0 && (
                  <Stat label="Cut out for windows" value={`${m.windows_area_sqft} sq ft`} />
                )}
              </div>
              <span className={basisClass(m.confidence)}>{m.confidence}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default ShapePanel;