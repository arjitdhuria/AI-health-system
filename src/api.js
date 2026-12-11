const TOKEN_KEY = "aihealth.token";

// Where the backend lives. Empty = same site (the backend serves this app). When the frontend is hosted on its
// own (e.g. Vercel), set VITE_API_URL to the backend address, e.g. https://ai-health-system.onrender.com
const API_BASE = ((import.meta.env && import.meta.env.VITE_API_URL) || "").replace(/\/+$/, "");

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* storage unavailable */ }
}

export class ApiError extends Error {
  constructor(message, status, kind = "api") {
    super(message);
    this.status = status;
    this.kind = kind;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

function detailText(detail) {
  if (!detail) return null;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => (d.msg || "").replace(/^Value error, /, "")).filter(Boolean).join(". ");
  }
  return null;
}

export async function api(path, { method = "GET", body, params, auth = true } = {}) {
  const url = new URL(`${API_BASE}/api${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
    });
  }
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(null, 0, "network");
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && auth && token) onUnauthorized();
    throw new ApiError(detailText(data?.detail), res.status);
  }
  return data;
}

/** Multipart upload (report files). */
export async function apiUpload(path, formData) {
  const headers = { Accept: "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, { method: "POST", headers, body: formData });
  } catch {
    throw new ApiError(null, 0, "network");
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(detailText(data?.detail), res.status);
  }
  return data;
}