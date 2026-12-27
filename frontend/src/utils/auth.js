import axios from "axios";

const KEY = "ert_token";
const API = "http://127.0.0.1:8000";

export function getToken() {
  return localStorage.getItem(KEY);
}

export function setToken(token) {
  localStorage.setItem(KEY, token);
  axios.defaults.headers.common.Authorization = `Bearer ${token}`;
}

export function clearToken() {
  localStorage.removeItem(KEY);
  delete axios.defaults.headers.common.Authorization;
}

// Restore the header on page load, so a refresh keeps you signed in
export function restoreToken() {
  const token = getToken();
  if (token) {
    axios.defaults.headers.common.Authorization = `Bearer ${token}`;
  }
  return token;
}

export async function signOutOnServer() {
  try {
    await axios.post(`${API}/api/auth/logout`);
  } catch {
  }
  clearToken();
}