import { useState } from "react";
import axios from "axios";

const API = "http://127.0.0.1:8000";

function RedesignPreview({ projectId }) {
  const [version, setVersion] = useState(null); // changes after each generate
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      await axios.post(`${API}/api/projects/${projectId}/redesign`);
      setVersion(Date.now()); // forces the browser to reload the image
    } catch (err) {
      setError(err.response?.data?.detail || "Could not generate the preview.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h2>Step 3: Redesign preview</h2>
      <p>
        Save your regions first, then generate the preview. Each shape with a
        material is coloured on your photo. Windows are left unchanged.
      </p>
      <p style={{ color: "#666" }}>
        This is a conceptual preview. The colours are approximate and not a
        construction-accurate render.
      </p>

      <button onClick={generate} disabled={busy}>
        {busy ? "Generating..." : version ? "Generate again" : "Generate preview"}
      </button>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {version && (
        <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
          <div style={{ flex: 1 }}>
            <p>Original</p>
            <img
              src={`${API}/api/projects/${projectId}/image`}
              alt="Original house"
              style={{ width: "100%", borderRadius: 8 }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <p>Redesigned (conceptual)</p>
            <img
              src={`${API}/api/projects/${projectId}/redesign?v=${version}`}
              alt="Redesigned house"
              style={{ width: "100%", borderRadius: 8 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default RedesignPreview;