// ═══════════════════════════════════════════════════════════════════
// AETHER — Event Detector Mount
// Invisible component: subscribes to physics store and fires notifications.
// Debounced — same event type cannot fire more than once per 15 seconds.
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useRef } from 'react';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';
import { detectEvents } from './eventDetector';

const DEBOUNCE_MS = 15_000;

export default function EventDetectorMount() {
  const features = useUIStore(s => s.features);
  const notify = useUIStore(s => s.notify);
  const lastFiredRef = useRef({});

  useEffect(() => {
    if (!features?.eventDetector) return;

    // Subscribe to simulationStore changes
    const unsub = useSimulationStore.subscribe(
      s => ({ physics: s.physics, params: s.params }),
      ({ physics, params }) => {
        const events = detectEvents(physics, params);
        const now = Date.now();

        for (const ev of events) {
          const lastFired = lastFiredRef.current[ev.type] ?? 0;
          if (now - lastFired > DEBOUNCE_MS) {
            lastFiredRef.current[ev.type] = now;
            const type = ev.severity === 'alert' ? 'warning' : ev.severity === 'warning' ? 'info' : 'info';
            notify(type, ev.message, 6000);
          }
        }
      }
    );

    return () => unsub();
  }, [features?.eventDetector, notify]);

  return null; // This component renders nothing
}
