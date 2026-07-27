// ═══════════════════════════════════════════════════════════════════
// AETHER — Reverse Physics Engine
// Given a desired observable (e.g. time dilation), solve for the
// physical parameters (mass, distance, spin) using Newton-Raphson.
//
// APPROXIMATION NOTE:
//   For Kerr metric, spin affects ISCO and frame-dragging but not
//   the simple Schwarzschild time dilation formula used here.
//   The solver therefore fixes spin as a free parameter and solves
//   for (mass, observerDistance) only from the scalar constraints.
//
// References:
//   Schwarzschild metric: MTW §32.2
//   Kerr metric ISCO: Bardeen, Press & Teukolsky 1972, ApJ 178, 347
// ═══════════════════════════════════════════════════════════════════

import {
  computeSchwarzschildRadius,
  computeTimeDilation,
  computeRedshift,
  computeEscapeVelocity,
  PHYSICS_CONSTANTS,
} from '../../store/simulationStore';

const MAX_ITER = 60;
const TOL = 1e-8;

// ── Individual solvers ────────────────────────────────────────────

/**
 * Solve for observer distance (in r_s) given desired time dilation.
 * τ/t = sqrt(1 - 1/r)  →  r = 1 / (1 - dilation²)
 * @param {number} targetDilation - desired dilation factor (0 < d < 1)
 * @returns {{ observerDistanceRs: number, error: string|null }}
 */
export function solveForDistanceFromDilation(targetDilation) {
  if (targetDilation <= 0 || targetDilation >= 1) {
    return { observerDistanceRs: null, error: 'Dilation must be strictly between 0 and 1.' };
  }
  const r = 1 / (1 - targetDilation * targetDilation);
  if (r <= 1) return { observerDistanceRs: null, error: 'Computed distance is inside event horizon.' };
  return { observerDistanceRs: r, error: null };
}

/**
 * Solve for observer distance given desired gravitational redshift z.
 * z = 1/sqrt(1 - 1/r) - 1  →  r = 1 / (1 - 1/(z+1)²)
 * @param {number} targetRedshift
 * @returns {{ observerDistanceRs: number, error: string|null }}
 */
export function solveForDistanceFromRedshift(targetRedshift) {
  if (targetRedshift <= 0) {
    return { observerDistanceRs: null, error: 'Redshift z must be positive.' };
  }
  const r = 1 / (1 - 1 / ((targetRedshift + 1) ** 2));
  if (r <= 1) return { observerDistanceRs: null, error: 'Computed distance is inside event horizon.' };
  return { observerDistanceRs: r, error: null };
}

/**
 * Solve for observer distance given desired escape velocity (fraction of c).
 * v_esc = sqrt(1/r)  →  r = 1/v²
 * @param {number} targetVescFractionC - 0 < v < 1
 */
export function solveForDistanceFromEscapeVelocity(targetVescFractionC) {
  if (targetVescFractionC <= 0 || targetVescFractionC >= 1) {
    return { observerDistanceRs: null, error: 'Escape velocity must be between 0c and 1c.' };
  }
  const r = 1 / (targetVescFractionC ** 2);
  return { observerDistanceRs: r, error: null };
}

/**
 * Solve for mass in solar masses given desired Schwarzschild radius in km.
 * r_s = 2GM/c²  →  M = r_s c² / (2G)
 * @param {number} targetRsKm
 */
export function solveForMassFromRs(targetRsKm) {
  if (targetRsKm <= 0) return { massSolar: null, error: 'Schwarzschild radius must be positive.' };
  const { G, c, M_sun } = PHYSICS_CONSTANTS;
  const rsMeters = targetRsKm * 1000;
  const massKg = (rsMeters * c * c) / (2 * G);
  const massSolar = massKg / M_sun;
  if (massSolar < 0.5 || massSolar > 100) {
    return {
      massSolar: null,
      error: `Computed mass (${massSolar.toExponential(2)} M☉) is outside the slider range (0.5–100 M☉).`,
    };
  }
  return { massSolar, error: null };
}

/**
 * Master solver: given a set of desired observables, return recommended params.
 * @param {{ timeDilation?: number, redshiftZ?: number, escapeVelocityC?: number, schwarzschildRadiusKm?: number }} targets
 * @param {{ currentMass: number, currentSpin: number }} current
 * @returns {{ params: object, warnings: string[] }}
 */
export function solveReversePhysics(targets, current) {
  const warnings = [];
  const params = {};

  if (targets.timeDilation !== undefined) {
    const { observerDistanceRs, error } = solveForDistanceFromDilation(targets.timeDilation);
    if (error) warnings.push(`Time dilation: ${error}`);
    else params.observerDistance = observerDistanceRs;
  }

  if (targets.redshiftZ !== undefined) {
    const { observerDistanceRs, error } = solveForDistanceFromRedshift(targets.redshiftZ);
    if (error) warnings.push(`Redshift: ${error}`);
    else params.observerDistance = observerDistanceRs;
  }

  if (targets.escapeVelocityC !== undefined) {
    const { observerDistanceRs, error } = solveForDistanceFromEscapeVelocity(targets.escapeVelocityC);
    if (error) warnings.push(`Escape velocity: ${error}`);
    else params.observerDistance = observerDistanceRs;
  }

  if (targets.schwarzschildRadiusKm !== undefined) {
    const { massSolar, error } = solveForMassFromRs(targets.schwarzschildRadiusKm);
    if (error) warnings.push(`Schwarzschild radius: ${error}`);
    else params.mass = massSolar;
  }

  return { params, warnings };
}
