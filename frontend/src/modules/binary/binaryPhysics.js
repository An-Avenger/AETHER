// ═══════════════════════════════════════════════════════════════════
// AETHER — Binary Black Hole Physics
// Keplerian orbit + Peters (1964) inspiral + merger physics
// ═══════════════════════════════════════════════════════════════════

import { PHYSICS_CONSTANTS, computeSchwarzschildRadius } from '../../store/simulationStore';

const { G, c, M_sun } = PHYSICS_CONSTANTS;

/**
 * Compute orbital parameters for an equal-mass binary
 * @param {number} m1Solar - mass of BH 1 in solar masses
 * @param {number} m2Solar - mass of BH 2 in solar masses
 * @param {number} separationRs - current separation in Schwarzschild radii of m1
 * @returns {object} orbital params
 */
export function computeBinaryOrbital(m1Solar, m2Solar, separationRs) {
  const m1 = m1Solar * M_sun;
  const m2 = m2Solar * M_sun;
  const M  = m1 + m2;
  const mu = (m1 * m2) / M;              // reduced mass
  const eta = mu / M;                     // symmetric mass ratio
  const rs1 = computeSchwarzschildRadius(m1Solar);
  const a = separationRs * rs1;           // physical separation (m)

  // Keplerian orbital period P = 2π √(a³ / GM)
  const orbitalPeriod = 2 * Math.PI * Math.sqrt((a * a * a) / (G * M));
  const orbitalFreq   = 1 / orbitalPeriod;

  // GW frequency = 2× orbital frequency (quadrupole)
  const fGW = 2 * orbitalFreq;

  // Orbital velocity (circular, Newtonian) v = √(GM / a)
  const vOrb = Math.sqrt(G * M / a);
  const vOrbFracC = vOrb / c;

  // Peters (1964) inspiral time for circular orbit
  // τ = (5/256) · (c⁵ · a⁴) / (G³ · M² · μ)
  const tau = (5 / 256) * (Math.pow(c, 5) * Math.pow(a, 4)) / (Math.pow(G, 3) * M * M * mu);

  // GW strain at distance D = 1 Mpc
  const D = 3.086e22; // 1 Mpc in meters
  const chirpMass = Math.pow(mu * mu * mu * M * M, 1 / 5);
  const h = (4 / D) * Math.pow(G * chirpMass / (c * c), 5 / 3) * Math.pow(Math.PI * fGW / c, 2 / 3);

  // Energy radiated per orbit (leading order)
  const dEdt = (32 / 5) * Math.pow(G, 4) * m1 * m1 * m2 * m2 * M / (Math.pow(c, 5) * Math.pow(a, 5));

  // ISCO separation (merger trigger) ≈ 6M/c² (total mass)
  const rISCO_binary = 6 * G * M / (c * c);

  // Merger condition
  const isMerging = a <= rISCO_binary;

  return {
    m1Solar,
    m2Solar,
    totalMassSolar: m1Solar + m2Solar,
    massRatio: m2Solar > 0 ? m1Solar / m2Solar : Infinity,
    eta,
    separationM: a,
    separationRs,
    orbitalPeriod,
    orbitalFreq,
    fGW,
    vOrbFracC,
    tau,
    h,
    dEdt,
    chirpMassSolar: chirpMass / M_sun,
    rISCO_binary: rISCO_binary / rs1, // in r_s units of m1
    isMerging,
  };
}

/**
 * Compute positions at a given orbital phase
 * @param {number} phase - orbital phase in radians
 * @param {number} m1 - mass 1
 * @param {number} m2 - mass 2
 * @param {number} separation - separation (arbitrary units for display)
 * @returns {object} positions {x1, z1, x2, z2}
 */
export function binaryPositions(phase, m1, m2, separation) {
  const M = m1 + m2;
  const r1 = separation * (m2 / M);   // distance of m1 from CoM
  const r2 = separation * (m1 / M);   // distance of m2 from CoM

  return {
    x1: -r1 * Math.cos(phase),
    z1: -r1 * Math.sin(phase),
    x2:  r2 * Math.cos(phase),
    z2:  r2 * Math.sin(phase),
  };
}

/**
 * Compute inspiral separation as function of time
 * a(t) = a0 * (1 - t/τ)^{1/4}
 */
export function inspiralSeparation(a0, tau, t) {
  const frac = Math.max(0, 1 - t / tau);
  return a0 * Math.pow(frac, 0.25);
}
