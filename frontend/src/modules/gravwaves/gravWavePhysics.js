// ═══════════════════════════════════════════════════════════════════
// AETHER — Gravitational Wave Physics
// Estimates frequency and strain for a hypothetical binary system
// based on the current black hole parameters.
//
// APPROXIMATION NOTE:
//   This is a single black hole simulation, not a true binary.
//   We MODEL a hypothetical equal-mass companion at 10× r_ISCO separation.
//   Frequency uses the quadrupole formula (Peters 1964).
//   Strain uses the leading-order quadrupole approximation.
//   This is for educational visualization only.
//
// References:
//   Peters 1964, Phys.Rev. 136, B1224
//   Cutler & Thorne 2002, gr-qc/0204090
// ═══════════════════════════════════════════════════════════════════

import { PHYSICS_CONSTANTS, computeSchwarzschildRadius, computeISCO } from '../../store/simulationStore';

/**
 * Estimate gravitational wave parameters for an equal-mass binary
 * with total mass 2×M at orbital radius r = 10 r_ISCO.
 *
 * @param {number} massSolar - mass of each BH in solar masses
 * @param {number} spin
 * @returns {{ fGW: number, strainH: number, tauMerge: number, chirpMass: number }}
 */
export function estimateGravWaveParams(massSolar, spin = 0) {
  const { G, c, M_sun } = PHYSICS_CONSTANTS;
  const M = massSolar * M_sun;           // kg (single BH mass)
  const M_total = 2 * M;                // total binary mass
  const mu = M / 2;                     // reduced mass (equal mass → M/2)
  const M_chirp = (mu ** 0.6) * (M_total ** 0.4); // chirp mass

  const rs = computeSchwarzschildRadius(massSolar);
  const r_isco = computeISCO(massSolar, spin);
  const r_orbit = 10 * r_isco;          // separation = 10 × ISCO

  if (r_orbit <= 0) return { fGW: 0, strainH: 0, tauMerge: 0, chirpMass: 0 };

  // Orbital frequency: f_orb = (1/2π) √(G M_total / r³)
  const f_orb = (1 / (2 * Math.PI)) * Math.sqrt((G * M_total) / (r_orbit ** 3));

  // GW frequency = 2× orbital frequency
  const fGW = 2 * f_orb;

  // Strain amplitude at 1 Mpc: h = (4/r) (G M_chirp / c²)^(5/3) (π f_GW)^(2/3) / c
  const d = 3.086e22; // 1 Mpc in meters
  const strainH = (4 / d) *
    ((G * M_chirp / (c ** 2)) ** (5 / 3)) *
    ((Math.PI * fGW) ** (2 / 3)) / c;

  // Time to merger (Peters formula): τ ≈ (12/85) r⁴ c⁵ / (G³ M² μ)
  const tauMerge = (12 / 85) * (r_orbit ** 4) * (c ** 5) /
    ((G ** 3) * (M_total ** 2) * mu);

  return {
    fGW: Math.max(0, fGW),
    strainH: Math.max(0, strainH),
    tauMerge: Math.max(0, tauMerge),
    chirpMass: M_chirp / M_sun,
  };
}
