// ═══════════════════════════════════════════════════════════════════
// AETHER — Simulation State Store (Zustand)
// Manages all black hole simulation parameters and physics state
// ═══════════════════════════════════════════════════════════════════

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

// ── Physical Constants ────────────────────────────────────────────
export const PHYSICS_CONSTANTS = {
  G: 6.674e-11,           // Gravitational constant (m³/kg/s²)
  c: 2.998e8,             // Speed of light (m/s)
  M_sun: 1.989e30,        // Solar mass (kg)
  hbar: 1.055e-34,        // Reduced Planck constant
  k_B: 1.381e-23,         // Boltzmann constant
};

// ── Default Simulation Parameters ────────────────────────────────
const DEFAULT_PARAMS = {
  // Black hole type
  blackHoleType: 'schwarzschild',   // 'schwarzschild' | 'kerr'

  // Black hole properties
  mass: 10,                         // Solar masses
  spin: 0.0,                        // Dimensionless spin parameter a/M (0 to 0.998)

  // Observer
  observerDistance: 50,             // Schwarzschild radii
  observerAngle: 75,                // degrees from pole (inclination)
  fieldOfView: 60,                  // degrees

  // Camera
  cameraTheta: Math.PI / 4,         // polar angle (radians)
  cameraPhi: 0,                     // azimuthal angle (radians)
  cameraRadius: 40,                 // distance from center (arbitrary units)
  cameraAutoRotate: false,
  cameraAutoRotateSpeed: 0.3,

  // Simulation
  simulationSpeed: 1.0,             // time multiplier
  timeScale: 1.0,                   // physical time scale
  isPaused: false,
  simulationTime: 0,                // elapsed sim time (seconds)

  // Accretion disk
  diskEnabled: true,
  diskDensity: 0.7,                 // 0-1
  diskTemperatureK: 1e7,            // Kelvin (inner edge ~10^7 K)
  diskBrightness: 1.0,              // 0-2
  diskInnerRadius: 1.0,             // in units of ISCO
  diskOuterRadius: 15.0,            // in units of r_s

  // Rendering
  renderQuality: 'high',            // 'low' | 'medium' | 'high' | 'ultra'
  bloomIntensity: 1.2,
  bloomRadius: 0.6,
  motionBlur: true,
  chromaticAberration: true,
  lensingStrength: 1.0,

  // Starfield & Environment
  backgroundQuality: 'medium',      // 'low' | 'medium' | 'high' | 'ultra'
  starDensity: 0.8,                 // 0-1
  starFieldEnabled: true,
  nebulaEnabled: true,

  // Lighting
  ambientIntensity: 0.05,
  diskLightIntensity: 2.0,

  // AI
  aiAssistanceMode: 'passive',      // 'off' | 'passive' | 'active'
};

// ── Derived Physics Utilities ─────────────────────────────────────

/**
 * Compute Schwarzschild radius r_s = 2GM/c²
 * @param {number} massSolar - mass in solar masses
 * @returns {number} Schwarzschild radius in meters
 */
export function computeSchwarzschildRadius(massSolar) {
  const { G, c, M_sun } = PHYSICS_CONSTANTS;
  const massKg = massSolar * M_sun;
  return (2 * G * massKg) / (c * c);
}

/**
 * Compute photon sphere radius r_ph = 3GM/c² = 1.5 r_s
 * @param {number} massSolar
 * @returns {number} photon sphere radius in meters
 */
export function computePhotonSphereRadius(massSolar) {
  return 1.5 * computeSchwarzschildRadius(massSolar);
}

/**
 * Compute ISCO (Innermost Stable Circular Orbit) for Schwarzschild
 * r_ISCO = 6GM/c² = 3 r_s
 * For Kerr, depends on spin (prograde/retrograde)
 * @param {number} massSolar
 * @param {number} spin - dimensionless spin a/M
 * @param {boolean} prograde
 * @returns {number} ISCO radius in meters
 */
export function computeISCO(massSolar, spin = 0, prograde = true) {
  const rs = computeSchwarzschildRadius(massSolar);
  if (Math.abs(spin) < 1e-6) {
    return 3 * rs; // 6M in geometric units
  }
  // Kerr ISCO (approximate, Bardeen-Press-Teukolsky)
  const a = Math.min(Math.abs(spin), 0.998);
  const Z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const Z2 = Math.sqrt(3 * a * a + Z1 * Z1);
  const rISCO_r = prograde
    ? 3 + Z2 - Math.sqrt((3 - Z1) * (3 + Z1 + 2 * Z2))
    : 3 + Z2 + Math.sqrt((3 - Z1) * (3 + Z1 + 2 * Z2));
  return rISCO_r * 0.5 * rs; // convert from M to rs units
}

/**
 * Compute escape velocity v_esc = sqrt(2GM/r)
 * @param {number} massSolar - mass in solar masses
 * @param {number} distanceRs - distance in Schwarzschild radii
 * @returns {number} escape velocity as fraction of c
 */
export function computeEscapeVelocity(massSolar, distanceRs) {
  if (distanceRs <= 1) return 1.0;
  return Math.sqrt(1 / distanceRs); // in units of c (at r_s: v=c)
}

/**
 * Compute gravitational time dilation factor
 * Δt' / Δt = sqrt(1 - r_s/r)
 * @param {number} distanceRs - distance in Schwarzschild radii
 * @returns {number} dilation factor (0 to 1; 0 = frozen at horizon)
 */
export function computeTimeDilation(distanceRs) {
  if (distanceRs <= 1) return 0;
  return Math.sqrt(1 - 1 / distanceRs);
}

/**
 * Compute gravitational redshift z = 1/sqrt(1 - r_s/r) - 1
 * @param {number} distanceRs
 * @returns {number} redshift z (positive = redshifted)
 */
export function computeRedshift(distanceRs) {
  if (distanceRs <= 1) return Infinity;
  return 1 / Math.sqrt(1 - 1 / distanceRs) - 1;
}

/**
 * Compute light deflection angle (weak-field limit)
 * α = 4GM / (bc²) = 2 r_s / b
 * @param {number} massSolar
 * @param {number} impactParamRs - impact parameter in Schwarzschild radii
 * @returns {number} deflection angle in radians
 */
export function computeDeflectionAngle(massSolar, impactParamRs) {
  if (impactParamRs <= 0) return Math.PI;
  return 2 / impactParamRs; // in units where r_s = 1
}

// ── Zustand Store ─────────────────────────────────────────────────
const useSimulationStore = create(
  subscribeWithSelector((set, get) => ({
    // All simulation parameters
    params: { ...DEFAULT_PARAMS },

    // Derived physics values (recomputed when mass/spin/distance change)
    physics: {
      schwarzschildRadius: computeSchwarzschildRadius(DEFAULT_PARAMS.mass),
      schwarzschildRadiusKm: computeSchwarzschildRadius(DEFAULT_PARAMS.mass) / 1000,
      photonSphereRadius: computePhotonSphereRadius(DEFAULT_PARAMS.mass),
      iscoRadius: computeISCO(DEFAULT_PARAMS.mass, DEFAULT_PARAMS.spin),
      escapeVelocityFractionC: computeEscapeVelocity(
        DEFAULT_PARAMS.mass,
        DEFAULT_PARAMS.observerDistance
      ),
      timeDilationFactor: computeTimeDilation(DEFAULT_PARAMS.observerDistance),
      redshift: computeRedshift(DEFAULT_PARAMS.observerDistance),
      deflectionAngleDeg: (computeDeflectionAngle(DEFAULT_PARAMS.mass, DEFAULT_PARAMS.observerDistance) * 180) / Math.PI,
    },

    // Performance metrics (updated by render loop)
    performance: {
      fps: 0,
      frameTime: 0,
      gpuMemoryMB: 0,
      rayCount: 0,
      physicsUpdateMs: 0,
      drawCalls: 0,
    },

    // Simulation runtime state
    runtime: {
      isInitialized: false,
      isLoading: true,
      loadProgress: 0,
      errorMessage: null,
      simulationTime: 0,
    },

    // ── Actions ──────────────────────────────────────────────────

    /**
     * Update a single parameter and recompute physics
     */
    setParam: (key, value) => {
      set((state) => {
        const newParams = { ...state.params, [key]: value };
        const newPhysics = derivePhysics(newParams);
        return { params: newParams, physics: newPhysics };
      });
    },

    /**
     * Update multiple parameters at once
     */
    setParams: (updates) => {
      set((state) => {
        const newParams = { ...state.params, ...updates };
        const newPhysics = derivePhysics(newParams);
        return { params: newParams, physics: newPhysics };
      });
    },

    /**
     * Update performance metrics from render loop
     */
    updatePerformance: (metrics) => {
      set((state) => ({
        performance: { ...state.performance, ...metrics },
      }));
    },

    /**
     * Advance simulation time
     */
    tick: (deltaMs) => {
      set((state) => {
        if (state.params.isPaused) return {};
        const dt = (deltaMs / 1000) * state.params.simulationSpeed;
        return {
          runtime: {
            ...state.runtime,
            simulationTime: state.runtime.simulationTime + dt,
          },
        };
      });
    },

    /**
     * Toggle pause
     */
    togglePause: () => {
      set((state) => ({
        params: { ...state.params, isPaused: !state.params.isPaused },
      }));
    },

    /**
     * Reset to default parameters
     */
    reset: () => {
      set({
        params: { ...DEFAULT_PARAMS },
        physics: derivePhysics(DEFAULT_PARAMS),
        runtime: { ...get().runtime, simulationTime: 0 },
      });
    },

    /**
     * Load a real astronomical preset (partial param overwrite)
     * @param {object} paramsPatch - from presetToParams()
     */
    loadPreset: (paramsPatch) => {
      set((state) => {
        const newParams = { ...state.params, ...paramsPatch };
        return { params: newParams, physics: derivePhysics(newParams) };
      });
    },


    /**
     * Mark initialization complete
     */
    setInitialized: (loaded = true) => {
      set((state) => ({
        runtime: { ...state.runtime, isInitialized: loaded, isLoading: !loaded },
      }));
    },

    /**
     * Update load progress (0-100)
     */
    setLoadProgress: (progress) => {
      set((state) => ({
        runtime: { ...state.runtime, loadProgress: progress },
      }));
    },
  }))
);

// ── Helper: Recompute all physics from params ─────────────────────
function derivePhysics(params) {
  const { mass, spin, observerDistance } = params;
  const safeDist = Math.max(observerDistance, 1.01);

  return {
    schwarzschildRadius: computeSchwarzschildRadius(mass),
    schwarzschildRadiusKm: computeSchwarzschildRadius(mass) / 1000,
    photonSphereRadius: computePhotonSphereRadius(mass),
    iscoRadius: computeISCO(mass, spin),
    escapeVelocityFractionC: computeEscapeVelocity(mass, safeDist),
    timeDilationFactor: computeTimeDilation(safeDist),
    redshift: computeRedshift(safeDist),
    deflectionAngleDeg:
      (computeDeflectionAngle(mass, safeDist) * 180) / Math.PI,
  };
}

export default useSimulationStore;
