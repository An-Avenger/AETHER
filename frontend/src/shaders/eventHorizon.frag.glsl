// ═══════════════════════════════════════════════════════════════════
// AETHER — Event Horizon Glow Fragment Shader
// Renders the characteristic limb-darkened glow of the BH shadow
// ═══════════════════════════════════════════════════════════════════

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

uniform float uTime;
uniform vec3  uGlowColor;
uniform float uGlowIntensity;
uniform float uRimPower;

void main() {
  // Fresnel / rim glow: bright at edges, dark at centre
  float rim = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewDir)));
  float glow = pow(rim, uRimPower);

  // Subtle pulsation
  float pulse = 0.92 + 0.08 * sin(uTime * 1.4);
  glow *= pulse;

  vec3 col = uGlowColor * glow * uGlowIntensity;
  float alpha = glow * 0.85;

  gl_FragColor = vec4(col, alpha);
}
