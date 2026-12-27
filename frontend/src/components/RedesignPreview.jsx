import { useState } from "react";
import axios from "axios";
import BeforeAfter from "./BeforeAfter";
import AuthImg from "./AuthImg";

const API = "http://127.0.0.1:8000";

function RedesignPreview({ projectId }) {
  const originalSrc = `${API}/api/projects/${projectId}/image`;
  const [version, setVersion] = useState(() => Date.now());
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const redesignSrc = `${API}/api/projects/${projectId}/redesign?v=${version}`;

  async function generate() {
    setBusy(true);
    setError("");
    try {
      await axios.post(`${API}/api/projects/${projectId}/redesign`);
      setVersion(Date.now());
      setMissing(false);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not generate the preview.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="toolbar">
        <p className="muted-small" style={{ margin: 0 }}>
          Drag the divider to compare the original with the redesign.
        </p>
        <button className="btn btn-primary toolbar-end" onClick={generate} disabled={busy}>
          {busy ? "Generating…" : "Generate preview"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {missing ? (
        <div className="photo-frame">
          <AuthImg src={originalSrc} alt="Original house" />
          <p className="muted">No preview yet. Press Generate preview.</p>
        </div>
      ) : (
        <BeforeAfter
          beforeSrc={originalSrc}
          afterSrc={redesignSrc}
          onAfterError={() => setMissing(true)}
        />
      )}

      <p className="muted-small">
        Approximate colours. This is a conceptual preview, not a construction-accurate render.
      </p>
    </div>
  );
}

export default RedesignPreview;