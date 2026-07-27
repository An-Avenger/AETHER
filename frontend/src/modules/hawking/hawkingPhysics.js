// ═══════════════════════════════════════════════════════════════════
// AETHER — Hawking Radiation Physics
// Computes Hawking temperature, luminosity, and lifetime.
//
// References:
//   Hawking 1974, Nature 248, 30
//   Page 1976, Phys.Rev.D 13, 198
// ═══════════════════════════════════════════════════════════════════

import { PHYSICS_CONSTANTS } from '../../store/simulationStore';

/**
 * Compute Hawking radiation properties for a Schwarzschild black hole.
 *
 * @param {number} massSolar
 * @returns {{ tempK: number, powerW: number, lifetimeYr: number }}
 */
export function computeHawkingRadiation(massSolar) {
  const { G, c, hbar, k_B, M_sun } = PHYSICS_CONSTANTS;
  const M = massSolar * M_sun;

  // Temperature: T = ℏc³ / (8πGMk_B)
  const tempK = (hbar * Math.pow(c, 3)) / (8 * Math.PI * G * M * k_B);

  // Luminosity (Stefan-Boltzmann limit): P = ℏc⁶ / (15360 π G² M²)
  // Note: this is an approximation assuming only photon emission.
  const powerW = (hbar * Math.pow(c, 6)) / (15360 * Math.PI * Math.pow(G, 2) * Math.pow(M, 2));

  // Lifetime: t_evap = 5120 π G² M³ / (ℏc⁴)
  const lifetimeSec = (5120 * Math.PI * Math.pow(G, 2) * Math.pow(M, 3)) / (hbar * Math.pow(c, 4));
  const lifetimeYr = lifetimeSec / (3600 * 24 * 365.25);

  return { tempK, powerW, lifetimeYr };
}
