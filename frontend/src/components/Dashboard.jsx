import { useEffect, useState } from "react";
import axios from "axios";
import UploadImage from "./UploadImage";
import Catalogue from "./MaterialCatalogue";
import AuthImg from "./AuthImg";

const API = "http://127.0.0.1:8000";

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: "numeric",
  });
}

function Dashboard({ onOpen, onUploaded }) {
  const [projects, setProjects] = useState([]);
  const [tab, setTab] = useState("projects");
  const [renaming, setRenaming] = useState(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  function load() {
    axios
      .get(`${API}/api/projects`)
      .then((res) => setProjects(res.data.projects))
      .catch(() => setError("Could not load projects. Is the backend running?"));
  }

  useEffect(load, []);

  async function saveName(id) {
    try {
      await axios.put(`${API}/api/projects/${id}/name`, { name: draft });
      setRenaming(null);
      load();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not rename the project.");
    }
  }


  async function deleteProject(p) {
    const ok = window.confirm(
      `Delete "${p.name}"? Its photo, shapes, scale, designs and report will be removed. This cannot be undone.`
    );
    if (!ok) return;
    try {
      await axios.delete(`${API}/api/projects/${p.project_id}`);
      load();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Could not delete the project.");
    }
  }


  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Pre-construction planning</p>
          <h1>Plan your exterior renovation with real numbers</h1>
          <p className="hero-text">
            Upload a photo, mark the walls and details, choose materials, and get
            quantities and costs you can take to a contractor.
          </p>
        </div>
        <div className="hero-stat">
          <span className="hero-stat-num">{projects.length}</span>
          <span>{projects.length === 1 ? "project" : "projects"}</span>
        </div>
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="segmented segmented-lg">
        <button
          className={`seg ${tab === "projects" ? "seg-active" : ""}`}
          onClick={() => setTab("projects")}
        >
          Projects
        </button>
        <button
          className={`seg ${tab === "catalogue" ? "seg-active" : ""}`}
          onClick={() => setTab("catalogue")}
        >
          Material catalogue
        </button>
      </div>

      {tab === "projects" ? (
        <div className="project-grid">
          <div className="new-tile">
            <h3>New project</h3>
            <UploadImage onUploaded={onUploaded} />
          </div>

          {projects.map((p) => (
            <article key={p.project_id} className="project-card">
              <div className="thumb">
                <AuthImg src={`${API}/api/projects/${p.project_id}/image`} alt="" loading="lazy" />
              </div>
              <div className="project-body">
                {renaming === p.project_id ? (
                  <div className="rename-row">
                    <input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
                    <button className="btn btn-small btn-primary" onClick={() => saveName(p.project_id)}>
                      Save
                    </button>
                    <button className="btn btn-small" onClick={() => setRenaming(null)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <h3>{p.name}</h3>
                )}
                <p className="muted-small">
                  {formatDate(p.created)} · {p.project_id.slice(0, 8)}
                </p>
                <div className="project-actions">
                  <button className="btn btn-primary btn-small" onClick={() => onOpen(p.project_id)}>
                    Open
                  </button>
                  <button
                    className="btn btn-small"
                    onClick={() => {
                      setRenaming(p.project_id);
                      setDraft(p.name);
                    }}
                  >
                    Rename
                  </button>
                  <button className="btn btn-small btn-danger" onClick={() => deleteProject(p)}>
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Catalogue />
      )}
    </>
  );
}

export default Dashboard;