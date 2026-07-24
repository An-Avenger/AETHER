// ═══════════════════════════════════════════════════════════════════
// AETHER — Accretion Disk Fragment Shader
// Physically-based blackbody spectrum + Doppler beaming
// ═══════════════════════════════════════════════════════════════════

varying vec2 vUv;
varying float vAngle;
varying float vRadius;
varying float vNormalizedRadius;

uniform float uTime;
uniform float uTemperature;       // Disk inner-edge temperature (Kelvin)
uniform float uBrightness;
uniform float uSpin;              // BH spin for Doppler asymmetry
uniform float uOpacity;
uniform float uInnerRadius;
uniform float uOuterRadius;

// ── Blackbody colour approximation ────────────────────────────────
// Maps temperature in Kelvin → RGB (Planckian locus)
vec3 blackbodyToRGB(float tempK) {
  // Normalise temperature range: 2000 K → 30000 K
  float t = clamp(tempK / 6504.0, 0.0, 1.0);

  vec3 col;
  // Red
  if (t <= 0.66) {
    col.r = 1.0;
  } else {
    col.r = clamp(329.698727 * pow(t * 100.0 - 60.0, -0.1332047592) / 255.0, 0.0, 1.0);
  }

  // Green
  if (t <= 0.66) {
    col.g = clamp((99.4708025861 * log(t * 100.0) - 161.1195681661) / 255.0, 0.0, 1.0);
  } else {
    col.g = clamp(288.1221695283 * pow(t * 100.0 - 60.0, -0.0755148492) / 255.0, 0.0, 1.0);
  }

  // Blue
  if (t >= 0.66) {
    col.b = 1.0;
  } else if (t <= 0.19) {
    col.b = 0.0;
  } else {
    col.b = clamp((138.5177312231 * log(t * 100.0 - 10.0) - 305.0447927307) / 255.0, 0.0, 1.0);
  }

  return col;
}

// ── Disk temperature profile: T(r) ∝ r^(-3/4) ────────────────────
float diskTemperature(float r, float rIn, float T0) {
  float ratio = rIn / max(r, rIn);
  return T0 * pow(ratio, 0.75);
}

void main() {
  float r = vRadius;

  // Fade at inner and outer edges
  float innerFade = smoothstep(uInnerRadius, uInnerRadius * 1.15, r);
  float outerFade = 1.0 - smoothstep(uOuterRadius * 0.7, uOuterRadius, r);
  float radialMask = innerFade * outerFade;

  if (radialMask < 0.001) discard;

  // Temperature at this radius
  float T = diskTemperature(r, uInnerRadius, uTemperature);

  // Blackbody colour
  vec3 col = blackbodyToRGB(T);

  // Relativistic Doppler beaming: material on approaching side (angle ~0) appears brighter
  float dopplerAngle = vAngle - uTime * 0.5;
  float dopplerFactor = 0.5 + 0.5 * cos(dopplerAngle);
  // Boosting: I_obs = I_emit * D^4, approximate as D^2 here for visual effect
  float dopplerBoost = 0.4 + 0.6 * dopplerFactor * dopplerFactor;

  // Density variation (turbulent inner disk)
  float turbulence = 0.85 + 0.15 * sin(vAngle * 7.0 + uTime * 2.0) * cos(r * 0.3 + uTime);

  // Combine
  float alpha = radialMask * dopplerBoost * turbulence * uBrightness * uOpacity;
  vec3 finalCol = col * dopplerBoost * uBrightness;

  // Inner glow (white-hot near event horizon)
  float innerGlow = smoothstep(uInnerRadius * 1.5, uInnerRadius, r);
  finalCol = mix(finalCol, vec3(1.0, 0.95, 0.8), innerGlow * 0.6);

  gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 1.0));
}
