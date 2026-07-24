import { apiFetch, clearSession, setSession } from './apiClient';
export async function signup(payload) { const result = await apiFetch('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }); setSession(result); return result.user; }
export async function login(payload) { const result = await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }); setSession(result); return result.user; }
export async function logout() { const refresh_token = sessionStorage.getItem('aether.refresh_token'); if (refresh_token) await apiFetch('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refresh_token }) }).catch(() => {}); clearSession(); }
export const getCurrentUser = () => apiFetch('/api/auth/me');
