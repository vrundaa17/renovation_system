import { useEffect, useState } from "react";
import axios from "axios";
import TopNav from "./components/TopNav";
import Dashboard from "./components/Dashboard";
import RegionEditor from "./components/RegionEditor";
import RedesignPreview from "./components/RedesignPreview";
import CostSummary from "./components/CostSummary";
import { basisClass } from "./utils/basis";
import "./styles/app.css";
import DesignsPanel from "./components/DesignsPanel";
import SignIn from "./components/SignIn";
import { getToken, clearToken, signOutOnServer } from "./utils/auth";

const API = "http://127.0.0.1:8000";

const TABS = [
  { id: "edit", label: "Mark & materials" },
  { id: "preview", label: "Preview" },
  { id: "costs", label: "Costs" },
  { id: "report", label: "Report" },
];

function ScaleChip({ scale, onSet }) {
  if (!scale) {
    return (
      <button className="scale-chip scale-chip-warn" onClick={onSet}>
        Set scale
      </button>
    );
  }
  const confidence = scale.confidence || "Reference-based estimate";
  return (
    <button className="scale-chip" onClick={onSet} title="Change the scale">
      1 px = {scale.ft_per_px.toFixed(4)} ft
      <span className={basisClass(confidence)}>{confidence}</span>
    </button>
  );
}

function SettingsPage() {
  const items = [
    "Currency and units",
    "Default coats for paint",
    "Default wastage",
    "Company name on reports",
    "Account and profile",
  ];
  return (
    <div>
      <h1>Settings</h1>
      <p className="muted">Coming soon. These options will be saved for your account.</p>
      <div className="settings-grid">
        {items.map((t) => (
          <div key={t} className="settings-item">
            <b>{t}</b>
            <span className="tag">Planned</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!getToken());
  const [view, setView] = useState("dashboard");
  const [project, setProject] = useState(null);
  const [scale, setScale] = useState(null);
  const [tab, setTab] = useState("edit");
  const [scaleRequest, setScaleRequest] = useState(0);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    axios
      .get(`${API}/api/auth/me`)
      .then((res) => setUser(res.data.user))
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  async function handleSignOut() {
    await signOutOnServer();
    setUser(null);
    setProject(null);
    setView("dashboard");
    window.history.replaceState(null, "", window.location.pathname);
  }
  function openProject(id) {
    setError("");
    axios
      .get(`${API}/api/projects/${id}`)
      .then((res) => {
        setProject(res.data);
        setView("project");
        setTab("edit");
        window.history.replaceState(null, "", `?project=${id}`);
      })
      .catch(() => setError("That project could not be opened. It may have been removed."));

    axios
      .get(`${API}/api/projects/${id}/scale`)
      .then((res) => setScale(res.data.ft_per_px ? res.data : null))
      .catch(() => setScale(null));
  }

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("project");
    if (id) openProject(id);
  }, []);

  function handleUploaded(data) {
    setProject(data);
    setScale(null);
    setTab("edit");
    setView("project");
    window.history.replaceState(null, "", `?project=${data.project_id}`);
  }

  function goTo(next) {
    setView(next);
    setProject(null);
    setScale(null);
    setError("");
    window.history.replaceState(null, "", window.location.pathname);
  }

  function requestScale() {
    setTab("edit");
    setScaleRequest((n) => n + 1);
  }

  async function downloadReport(id) {
    setDownloading(true);
    try {
      const res = await axios.get(`${API}/api/projects/${id}/report`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `report-${id.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Could not create the report. Check that the scale is saved and at least one shape is saved.");
    } finally {
      setDownloading(false);
    }
  }

  const id = project?.project_id;

  if (checking) {
    return <div className="signin-wrap"><p className="muted">Loading…</p></div>;
  }

  if (!user) {
    return <SignIn onSignedIn={setUser} />;
  }

  return (
    <div>
      <TopNav view={view} onNavigate={goTo} user={user} onSignOut={handleSignOut} />

      <main className="app">
        {error && <div className="alert alert-error">{error}</div>}

        {view === "dashboard" && <Dashboard onOpen={openProject} onUploaded={handleUploaded} />}

        {view === "settings" && <SettingsPage />}

        {view === "project" && project && (
          <>
            <div className="project-head">
              <div>
                <button className="back" onClick={() => goTo("dashboard")}>← All projects</button>
                <h1>Project {id.slice(0, 8)}</h1>
                <p className="muted-small">Photo {project.width} × {project.height} px</p>
              </div>
              <ScaleChip scale={scale} onSet={requestScale} />
            </div>
            {!scale && (
              <div className="alert alert-warn scale-banner">
                <b>Set the scale before you measure.</b>
                <p>
                  The app sees only pixels, not feet. Without a scale it cannot calculate
                  areas, quantities, costs or the report, so those stay empty. You can draw
                  and label shapes now, but to get numbers, click <b>Set scale</b> at the top
                  right, click the two edges of a known object such as the front door, and
                  enter its real width.
                </p>
              </div>
            )}
            <nav className="tabs">
              {TABS.map((t, n) => (
                <button
                  key={t.id}
                  className={`tab ${tab === t.id ? "tab-active" : ""}`}
                  onClick={() => setTab(t.id)}
                >
                  <span className="tab-num">{n + 1}</span>
                  {t.label}
                </button>
              ))}
            </nav>

            <section hidden={tab !== "edit"}>
              <RegionEditor
                projectId={id}
                width={project.width}
                height={project.height}
                scale={scale}
                onScaleSaved={setScale}
                scaleRequest={scaleRequest}
              />
            </section>

            <section hidden={tab !== "preview"}>
              <RedesignPreview projectId={id} />
              <DesignsPanel
                projectId={id}
                onApplied={() => {
                  setReloadKey((k) => k + 1);
                  setTab("edit");
                }}
              />
            </section>

            <section hidden={tab !== "costs"}>
              <CostSummary projectId={id} />
            </section>

            <section hidden={tab !== "report"}>
              <div className="report-card">
                <h2>Download the report</h2>
                <p className="muted">A five-page PDF to share with a contractor.</p>
                <ul className="includes">
                  <li>Original and redesigned photos</li>
                  <li>Materials for each shape</li>
                  <li>Areas and quantities</li>
                  <li>Costs and category totals</li>
                  <li>Assumptions and limitations</li>
                </ul>
                {!scale && (
                  <div className="alert alert-warn">
                    Set the scale first. Areas and costs need it.
                  </div>
                )}
                <button
                  className="btn btn-primary"
                  onClick={() => downloadReport(id)}
                  disabled={downloading || !scale}
                >
                  {downloading ? "Creating report…" : "Download PDF report"}
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;