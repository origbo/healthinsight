async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!res.ok) {
    const err = new Error(data?.error || `HTTP_${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function apiLogin(email, password) {
  return apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

async function apiSignup(payload) {
  return apiFetch("/api/auth/signup", { method: "POST", body: JSON.stringify(payload) });
}

async function apiLogout() {
  return apiFetch("/api/auth/logout", { method: "POST" });
}

async function apiMe() {
  return apiFetch("/api/auth/me");
}

async function apiGetWeek() {
  return apiFetch("/api/health/week");
}

async function apiLogDay(payload) {
  return apiFetch("/api/health/log", { method: "POST", body: JSON.stringify(payload) });
}

