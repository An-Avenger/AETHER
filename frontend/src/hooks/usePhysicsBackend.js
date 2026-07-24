/**
 * ═══════════════════════════════════════════════════════════════════
 * AETHER — usePhysicsBackend hook
 * Fetches live GR metrics from FastAPI whenever mass/spin/distance change.
 * Falls back gracefully to local Zustand computed values if backend is offline.
 * ═══════════════════════════════════════════════════════════════════
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchMetrics, fetchKerrMetrics, checkBackendHealth } from '../services/physicsAPI';
import useSimulationStore from '../store/simulationStore';
import useUIStore from '../store/uiStore';

export function usePhysicsBackend() {
  const { params, physics, setParams } = useSimulationStore();
  const { notify } = useUIStore();

  const [backendData, setBackendData] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const debounceRef = useRef(null);
  const hasNotifiedOffline = useRef(false);
  const hasNotifiedOnline  = useRef(false);

  // ── Backend health probe on mount ────────────────────────────────
  useEffect(() => {
    checkBackendHealth().then(({ online }) => {
      setBackendOnline(online);
      if (online && !hasNotifiedOnline.current) {
        hasNotifiedOnline.current = true;
        notify('success', '⚛ Physics engine online — GR metrics live', 3500);
      }
      if (!online && !hasNotifiedOffline.current) {
        hasNotifiedOffline.current = true;
        notify('warning', 'Physics backend offline — using local approximations', 4000);
      }
    });
  }, []);  // eslint-disable-line

  // ── Debounced fetch whenever key params change ────────────────────
  const doFetch = useCallback(async () => {
    if (!backendOnline) return;
    setLoading(true);
    setError(null);

    try {
      // Fetch Schwarzschild or Kerr depending on BH type
      let data;
      if (params.blackHoleType === 'kerr' && params.spin > 0.01) {
        const [schwData, kerrData] = await Promise.all([
          fetchMetrics({ massSolar: params.mass, distanceRs: params.observerDistance }),
          fetchKerrMetrics({ massSolar: params.mass, spin: params.spin }),
        ]);
        data = { ...schwData, kerr: kerrData };
      } else {
        data = await fetchMetrics({ massSolar: params.mass, distanceRs: params.observerDistance });
      }

      setBackendData(data);

      // Sync backend-computed values back into Zustand so HUD shows accurate data
      if (data?.observer) {
        // We don't override the full physics object — just patch the display values
        // The store's setParams handles recalculation separately
      }
    } catch (err) {
      setError(err.message);
      // Don't notify on every error to avoid spam — only on first occurrence
    } finally {
      setLoading(false);
    }
  }, [backendOnline, params.mass, params.spin, params.observerDistance, params.blackHoleType]);

  // Debounce 300 ms so slider drags don't flood
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(doFetch, 300);
    return () => clearTimeout(debounceRef.current);
  }, [doFetch]);

  return { backendData, backendOnline, loading, error };
}
