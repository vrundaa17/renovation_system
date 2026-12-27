import { useState } from "react";
import axios from "axios";
import { setToken } from "../utils/auth";

const API = "http://127.0.0.1:8000";

function errorText(err) {
  const detail = err.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return "Please check the email and password fields.";
  return "Could not reach the server. Is the backend running?";
}

function SignIn({ onSignedIn }) {
  const [mode, setMode] = useState("login"); // "login" or "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const url = mode === "login" ? `${API}/api/auth/login` : `${API}/api/auth/register`;
      const body = mode === "login"
        ? { email, password }
        : { email, password, name };
      const res = await axios.post(url, body);
      setToken(res.data.token);
      onSignedIn(res.data.user);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="signin-wrap">
      <form className="signin-card" onSubmit={submit}>
        <div className="brand-mark signin-mark">⌂</div>
        <h2>{mode === "login" ? "Sign in" : "Create your account"}</h2>
        <p className="muted-small">
          {mode === "login"
            ? "Your projects are private to your account."
            : "Create an account to keep your projects private."}
        </p>

        {mode === "register" && (
          <label className="field">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </label>
        )}

        <label className="field">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <label className="field">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "register" ? 8 : undefined}
            required
          />
          {mode === "register" && (
            <span className="muted-small">At least 8 characters.</span>
          )}
        </label>

        {error && <div className="alert alert-error">{error}</div>}

        <button className="btn btn-primary signin-submit" type="submit" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
        </button>

        <p className="muted-small signin-switch">
          {mode === "login" ? "New here? " : "Already have an account? "}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </form>
    </div>
  );
}

export default SignIn;