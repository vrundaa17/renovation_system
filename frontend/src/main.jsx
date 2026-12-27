import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { restoreToken } from "./utils/auth";

restoreToken();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);