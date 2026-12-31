const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export function getToken() {
  return localStorage.getItem("token");
}

export function setToken(t) {
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text}`);
  }
  return res.json();
}

export const api = {
  // auth
  register: (email, password) =>
    request("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: async (email, password) => {
    // OAuth2 form-encoded
    const body = new URLSearchParams({ username: email, password });
    const res = await fetch(`${BASE}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) throw new Error(`Login failed: ${res.status}`);
    const data = await res.json();
    setToken(data.access_token);
    return data;
  },
  logout: () => setToken(null),

  // sites
  listSites: () => request("/api/v1/sites"),
  createSite: (payload) =>
    request("/api/v1/sites", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  siteChecks: (id, limit = 50) =>
    request(`/api/v1/sites/${id}/checks?limit=${limit}`),
  deleteSite: (id) => request(`/api/v1/sites/${id}`, { method: "DELETE" }),

  // public
  publicStatus: (slug) => request(`/api/v1/public/status/${slug}`),
};