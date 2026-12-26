import { useEffect, useState } from "react";
import axios from "axios";
import UploadImage from "./components/UploadImage";
import RegionEditor from "./components/RegionEditor";
import MaterialCatalogue from "./components/MaterialCatalogue";
import RedesignPreview from "./components/RedesignPreview";
import ScaleSetter from "./components/ScaleSetter";
import CostSummary from "./components/CostSummary";


const API = "http://127.0.0.1:8000";

function App() {
  const [project, setProject] = useState(null);
  const [loadError, setLoadError] = useState("");


  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("project");
    if (!id) return;
    axios
      .get(`${API}/api/projects/${id}`)
      .then((res) => setProject(res.data))
      .catch(() => setLoadError("Project not found. Upload the photo again."));
  }, []);


  function handleUploaded(data) {
    setProject(data);
    window.history.replaceState(null, "", `?project=${data.project_id}`);
  }

  return (
    <div style={{ padding: 40, fontFamily: "sans-serif", maxWidth: 800 }}>
      <h1>Exterior Renovation System</h1>

      <h2>Step 1: Upload house photo</h2>
      <UploadImage onUploaded={handleUploaded} />

      {loadError && <p style={{ color: "red" }}>{loadError}</p>}

      {project && (
        <>
          <p>
            Project ID: {project.project_id} ({project.width} x {project.height} px)
          </p>
          <h2>Step 2: Mark building regions</h2>
          <RegionEditor
            projectId={project.project_id}
            width={project.width}
            height={project.height}
          />
          <RedesignPreview projectId={project.project_id} />
          <h2>Step 4: Set the scale</h2>
          <ScaleSetter
            projectId={project.project_id}
            width={project.width}
            height={project.height}
          />
          <h2>Step 5: Costs and rates</h2>
          <CostSummary projectId={project.project_id} />
        </>
      )}
      <div style={{ marginTop: 40 }}>
        <MaterialCatalogue />
      </div>
    </div>

  );
}

export default App;