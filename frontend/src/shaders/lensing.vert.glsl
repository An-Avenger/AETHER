// ═══════════════════════════════════════════════════════════════════
// AETHER — Gravitational Lensing Vertex Shader
// Displaces background geometry based on Schwarzschild potential
// ═══════════════════════════════════════════════════════════════════

varying vec2 vUv;
varying vec3 vWorldPos;
varying float vDistToCenter;

uniform float uTime;
uniform float uLensingStrength;
uniform float uBlackHoleRadius;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;

  // Distance from BH center in world space
  float dist = length(worldPos.xyz);
  vDistToCenter = dist;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
