import { useEffect, useState } from "react";
import UploadImage from "./components/UploadImage";
import axios from "axios";

function App() {
  // const [status, setStatus] = useState("checking...");
  const [project, setProject] = useState(null);
  
  return (
    <div style={{ padding: 40, fontFamily: "sans-serif", maxWidth: 800 }}>
      <h1>Renovation System</h1>
      <h2>Step 1: Upload house photo</h2>
      <UploadImage onUploaded={setProject} />

      {project && (
        <p>
          Project ID: {project.project_id} ({project.width} x {project.height} px)
        </p>
      )}
    </div>
  );
}

export default App;