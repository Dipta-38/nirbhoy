const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const TOKEN_KEY = "nirbhoy.token";
const LEGACY_TOKEN_KEY = "token";
const listeners = new Set();

export function getToken() {
  const token =
    localStorage.getItem(TOKEN_KEY) ||
    sessionStorage.getItem(TOKEN_KEY) ||
    localStorage.getItem(LEGACY_TOKEN_KEY);
  if (!token) return null;

  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      clearToken();
      return null;
    }
  } catch {
    clearToken();
    return null;
  }
  return token;
}

export function setToken(token, persistent = true) {
  clearToken(false);
  if (token) {
    const storage = persistent ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, token);
  }
  notify();
}

export function clearToken(notifyListeners = true) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (notifyListeners) notify();
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeAuth(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (res.status === 401) {
    clearToken();
  }
  if (!res.ok) {
    const text = await res.text();
    let message = text;
    try {
      message = JSON.parse(text).detail || text;
    } catch {
      message = text;
    }
    throw new Error(message || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  register: (email, password) =>
    request("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  login: async (email, password, persistent = true) => {
    const body = new URLSearchParams({ username: email, password });
    const res = await fetch(`${BASE}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || "Invalid email or password");
    }
    const data = await res.json();
    setToken(data.access_token, persistent);
    return data;
  },

  logout: () => clearToken(),

  me: () => request("/api/v1/auth/me"),

  // Telegram connect flow (chat_id ম্যানুয়ালি সেট করা নেই)
  telegramConnectLink: () =>
    request("/api/v1/auth/me/telegram/connect", { method: "POST" }),

  testTelegram: () =>
    request("/api/v1/auth/me/telegram/test", { method: "POST" }),

  telegramStatus: () => request("/internal/telegram-status"),

  // Sites
  listSites: () => request("/api/v1/sites"),

  createSite: (payload) =>
    request("/api/v1/sites", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  siteChecks: (id, limit = 50) =>
    request(`/api/v1/sites/${id}/checks?limit=${limit}`),

  recheckSite: (id) =>
    request(`/api/v1/sites/${id}/recheck`, { method: "POST" }),

  deleteSite: (id) =>
    request(`/api/v1/sites/${id}`, { method: "DELETE" }),

  // Public
  publicStatus: (slug) => request(`/api/v1/public/status/${slug}`),

  // Generic helpers (Settings পেজে ব্যবহারের জন্য)
  get: (path) => request(path),
  post: (path, body) =>
    request(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    }),
};