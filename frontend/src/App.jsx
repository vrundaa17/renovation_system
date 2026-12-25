import { useEffect, useState } from "react";
import axios from "axios";

function App() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    axios
      .get("http://127.0.0.1:8000/api/health")
      .then((res) => setStatus(JSON.stringify(res.data)))
      .catch(() => setStatus("could not reach backend"));
  }, []);

  return (
    <div style={{ padding: 40, fontFamily: "sans-serif" }}>
      <h1>Renovation System</h1>
    </div>
  );
}

export default App;