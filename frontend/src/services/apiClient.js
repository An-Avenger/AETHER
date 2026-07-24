const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const ACCESS = 'aether.access_token';
const REFRESH = 'aether.refresh_token';

export function getAccessToken() { return sessionStorage.getItem(ACCESS); }
export function clearSession() { sessionStorage.removeItem(ACCESS); sessionStorage.removeItem(REFRESH); }
export function setSession(tokens) { sessionStorage.setItem(ACCESS, tokens.access_token); sessionStorage.setItem(REFRESH, tokens.refresh_token); }

async function refresh() {
  const refreshToken = sessionStorage.getItem(REFRESH);
  if (!refreshToken) return false;
  const res = await fetch(`${API_URL}/api/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: refreshToken }) });
  if (!res.ok) { clearSession(); return false; }
  setSession(await res.json()); return true;
}

export async function apiFetch(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});
  const token = getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  let res;
  try { res = await fetch(`${API_URL}${path}`, { ...options, headers }); }
  catch (error) { throw new Error('Network error. Please check your connection and retry.'); }
  if (res.status === 401 && retry && await refresh()) return apiFetch(path, options, false);
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.detail || body.error || `Request failed (${res.status})`);
  return body;
}
export { API_URL };
