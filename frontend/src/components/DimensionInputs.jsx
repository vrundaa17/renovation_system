function DimensionInputs({ region, onChange }) {
  if (region.label === "Window") return null;

  const isRailing = region.rate_snapshot?.unit === "running ft";
  const isPillar = region.label === "Pillar";

  const fields = isRailing
    ? [["length_ft", "Length"]]
    : isPillar
      ? [["width_ft", "Width"], ["depth_ft", "Depth"], ["height_ft", "Height"]]
      : [["width_ft", "Width"], ["height_ft", "Height"]];

  const dims = region.dimensions || {};

  function setField(key, value) {
    const next = { ...dims };
    if (value === "") delete next[key];
    else next[key] = Number(value);
    onChange(Object.keys(next).length ? next : null);
  }

  return (
    <div className="dims" title="Leave blank to use the drawn outline">
      <div className="dims-title">Real size (ft)</div>
      <div className="dims-row">
        {fields.map(([key, text]) => (
          <label key={key} className="dim">
            {text}
            <input
              type="number"
              min="0"
              step="0.1"
              value={dims[key] ?? ""}
              onChange={(e) => setField(key, e.target.value)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export default DimensionInputs;