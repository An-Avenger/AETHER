/**
 * ═══════════════════════════════════════════════════════════════════
 * AETHER — Backend Physics API Service
 * Wraps all /api/physics/* backend endpoints with caching
 * and error handling. Returns live GR metrics from FastAPI.
 * ═══════════════════════════════════════════════════════════════════
 */

import { apiFetch as clientFetch } from './apiClient';

// ── Fetch with timeout & error handling ──────────────────────────
async function apiFetch(path, options = {}) {
  return clientFetch(path, options);
}

// ── Cache ─────────────────────────────────────────────────────────
const cache = new Map();
function cacheKey(path, params) {
  return path + JSON.stringify(params);
}
function getCached(key, ttlMs = 2000) {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < ttlMs) return entry.data;
  return null;
}
function setCache(key, data) {
  cache.set(key, { data, ts: Date.now() });
}

// ── API Methods ───────────────────────────────────────────────────

/**
 * Fetch full Schwarzschild metrics + observer observables.
 * Cached for 2 seconds so slider drag doesn't flood the backend.
 */
export async function fetchMetrics({ massSolar, distanceRs }) {
  const key = cacheKey('/api/physics/metrics', { massSolar, distanceRs });
  const hit = getCached(key, 1500);
  if (hit) return hit;

  const params = new URLSearchParams({
    mass_solar: massSolar,
    distance_rs: distanceRs,
  });
  const data = await apiFetch(`/api/physics/metrics?${params}`);
  setCache(key, data);
  return data;
}

/**
 * Integrate a null geodesic (photon trajectory) for visualisation.
 */
export async function fetchGeodesic({ massSolar, impactParamRs, nSteps = 1200 }) {
  const data = await apiFetch('/api/physics/geodesic', {
    method: 'POST',
    body: JSON.stringify({
      mass_solar:      massSolar,
      impact_param_rs: impactParamRs,
      n_steps:         nSteps,
      dphi:            0.003,
    }),
  });
  return data;
}

/**
 * Fetch accretion disk temperature radial profile.
 */
export async function fetchDiskTemperature({ massSolar, rRsMin = 3.0, rRsMax = 25.0, nPoints = 80 }) {
  const key = cacheKey('/api/physics/disk-temperature', { massSolar, rRsMin, rRsMax });
  const hit = getCached(key, 3000);
  if (hit) return hit;

  const data = await apiFetch('/api/physics/disk-temperature', {
    method: 'POST',
    body: JSON.stringify({
      mass_solar:  massSolar,
      r_rs_min:    rRsMin,
      r_rs_max:    rRsMax,
      n_points:    nPoints,
      accretion_rate_msun_yr: 0.016,
    }),
  });
  setCache(key, data);
  return data;
}

/**
 * Fetch Kerr metric parameters.
 */
export async function fetchKerrMetrics({ massSolar, spin }) {
  const key = cacheKey('/api/physics/kerr', { massSolar, spin });
  const hit = getCached(key, 2000);
  if (hit) return hit;

  const params = new URLSearchParams({ mass_solar: massSolar, spin });
  const data = await apiFetch(`/api/physics/kerr?${params}`);
  setCache(key, data);
  return data;
}

/**
 * Fetch ergosphere shape for Kerr BH visualisation.
 */
export async function fetchErgosphere({ massSolar, spin, nTheta = 64 }) {
  const data = await apiFetch('/api/physics/kerr/ergosphere', {
    method: 'POST',
    body: JSON.stringify({ mass_solar: massSolar, spin, n_theta: nTheta }),
  });
  return data;
}

/**
 * Fetch Hawking radiation data.
 */
export async function fetchHawkingRadiation({ massSolar }) {
  const key = cacheKey('/api/physics/hawking', { massSolar });
  const hit = getCached(key, 5000);
  if (hit) return hit;

  const params = new URLSearchParams({ mass_solar: massSolar });
  const data = await apiFetch(`/api/physics/hawking?${params}`);
  setCache(key, data);
  return data;
}

/**
 * Check if backend is reachable.
 */
export async function checkBackendHealth() {
  try {
    const data = await apiFetch('/api/health');
    return { online: true, data };
  } catch {
    return { online: false };
  }
}
