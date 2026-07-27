// ═══════════════════════════════════════════════════════════════════
// AETHER — Event Detector
// Monitors physics state and raises scientific event notifications.
// Reads existing simulationStore — never writes to it.
// ═══════════════════════════════════════════════════════════════════

/**
 * All detectable event types.
 * @typedef {'einstein_ring'|'photon_sphere_edge'|'isco_approach'|'extreme_lensing'|'photon_capture'|'time_dilation_critical'} EventType
 */

/**
 * Run detection pass on current physics snapshot.
 * @param {{ observerDistance: number, timeDilationFactor: number, deflectionAngleDeg: number, redshift: number, iscoRadius: number, schwarzschildRadius: number }} physics
 * @param {{ mass: number, observerAngle: number }} params
 * @returns {Array<{ type: EventType, severity: 'info'|'warning'|'alert', message: string }>}
 */
export function detectEvents(physics, params) {
  const events = [];
  const r = params.observerDistance ?? 50;

  // ── 1. Einstein Ring condition ───────────────────────────────────
  // Perfect ring when observer, BH, and source are exactly aligned (inclination ≈ 0°)
  // Approximate: within 2° of equatorial plane when observer is > 5 r_s
  if (Math.abs(params.observerAngle - 90) < 5 && r > 3) {
    events.push({
      type: 'einstein_ring',
      severity: 'alert',
      message: '🔮 Einstein Ring detected — observer nearly aligned with optical axis.',
    });
  }

  // ── 2. Photon sphere proximity ───────────────────────────────────
  // Photon sphere at r = 1.5 r_s; visible when observer inside 3 r_s
  if (r > 1 && r < 3) {
    events.push({
      type: 'photon_sphere_edge',
      severity: 'warning',
      message: '⚡ Observer within photon sphere region (r < 3rₛ). Extreme lensing active.',
    });
  }

  // ── 3. ISCO approach ─────────────────────────────────────────────
  // ISCO ≈ 3 r_s (Schwarzschild); warn if observer < 3.5 r_s
  if (r > 1 && r < 3.5) {
    events.push({
      type: 'isco_approach',
      severity: 'warning',
      message: '🌀 Observer approaching ISCO. Innermost stable orbit at r = 3rₛ.',
    });
  }

  // ── 4. Extreme lensing ───────────────────────────────────────────
  if ((physics.deflectionAngleDeg ?? 0) > 90) {
    events.push({
      type: 'extreme_lensing',
      severity: 'info',
      message: `✦ Extreme gravitational lensing: deflection = ${physics.deflectionAngleDeg?.toFixed(1)}°`,
    });
  }

  // ── 5. Critical time dilation ────────────────────────────────────
  if ((physics.timeDilationFactor ?? 1) < 0.2) {
    events.push({
      type: 'time_dilation_critical',
      severity: 'alert',
      message: `⏱ Critical time dilation: τ/t = ${(physics.timeDilationFactor * 100).toFixed(2)}% — observer time nearly frozen.`,
    });
  }

  // ── 6. Redshift > 5 ──────────────────────────────────────────────
  if (isFinite(physics.redshift) && physics.redshift > 5) {
    events.push({
      type: 'extreme_lensing',
      severity: 'info',
      message: `🔴 Extreme gravitational redshift z = ${physics.redshift?.toFixed(2)} detected.`,
    });
  }

  return events;
}
