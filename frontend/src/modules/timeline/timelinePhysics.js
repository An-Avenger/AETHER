// ═══════════════════════════════════════════════════════════════════
// AETHER — Scientific Timeline Physics
// Computes proper time rates for different observers.
//
// References:
//   Schwarzschild metric proper time: MTW §25.5
//   Gravitational time dilation: Pound-Rebka 1959
// ═══════════════════════════════════════════════════════════════════

/**
 * Compute the ratio of proper time tick rates for three clocks:
 *  - Earth (far field, flat spacetime reference)
 *  - Observer at radius r from BH
 *  - Photon (no proper time; displays phase accumulation instead)
 *
 * @param {{ observerDistance: number, schwarzschildRadiusKm: number, timeDilationFactor: number, redshift: number }} physics
 * @returns {{ earthRate: number, observerRate: number, photonPhase: number, ratioLabel: string }}
 */
export function computeTimelineRates(physics) {
  const { timeDilationFactor, redshift, observerDistance } = physics;

  // Earth: approximated at 1e9 r_s → dilation ≈ 1.000000...
  const earthRate = 1.0; // coordinate time reference

  // Observer: sqrt(1 - r_s/r)
  const observerRate = Math.max(0, timeDilationFactor ?? 0);

  // Photon: has zero proper time; we show accumulated phase
  // φ = (1 + z) factor (blueshift seen by distant receiver)
  const photonPhase = 1 / (1 + (redshift ?? 0));

  // How many Earth seconds pass per observer second
  const ratio = observerRate > 0 ? (earthRate / observerRate).toFixed(3) : '∞';

  return { earthRate, observerRate, photonPhase, ratio };
}

/**
 * Format a proper-time rate as a readable string.
 * @param {number} rate - fraction of coordinate time (0–1)
 * @returns {string}
 */
export function formatRate(rate) {
  if (rate >= 0.9999) return '≈ 1:1 (flat space)';
  if (rate <= 0) return 'Frozen (event horizon)';
  return `${(rate * 100).toFixed(3)}% of coord. time`;
}
