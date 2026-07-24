import { apiFetch } from './apiClient';
export const listSimulations = (page = 1, search = '') => apiFetch(`/api/simulations?page=${page}&search=${encodeURIComponent(search)}`);
export const saveSimulation = (name, parameters) => apiFetch('/api/simulations', { method: 'POST', body: JSON.stringify({ name, parameters }) });
export const updateSimulation = (id, name, parameters) => apiFetch(`/api/simulations/${id}`, { method: 'PUT', body: JSON.stringify({ name, parameters }) });
export const deleteSimulation = id => apiFetch(`/api/simulations/${id}`, { method: 'DELETE' });
