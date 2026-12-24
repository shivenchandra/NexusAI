const API_BASE = "/api";
const TOKEN_KEY = "nexusai_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !(options.body instanceof URLSearchParams) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    if (res.status === 401 && path !== "/auth/login") {
      setToken(null);
    }
    const detail = data && typeof data === "object" ? data.detail : data;
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  login: async (email, password) => {
    const body = new URLSearchParams({ username: email, password });
    const data = await request("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    setToken(data.access_token);
    return data;
  },
  register: (email, password, company_name) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, company_name }),
    }),
  me: () => request("/auth/me"),
  addMember: (email, password) =>
    request("/auth/users", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  listDocuments: () => request("/documents"),
  uploadDocument: (file, visibility) => {
    const form = new FormData();
    form.append("file", file);
    form.append("visibility", visibility);
    return request("/documents/upload", { method: "POST", body: form });
  },
  ask: (question, top_k = 4) =>
    request("/ask", {
      method: "POST",
      body: JSON.stringify({ question, top_k }),
    }),
  search: (query, top_k = 6) =>
    request("/search", {
      method: "POST",
      body: JSON.stringify({ query, top_k }),
    }),
  getAudit: () => request("/audit"),
  getCacheStats: () => request("/cache/stats"),
  clearCache: () => request("/cache", { method: "DELETE" }),
};
