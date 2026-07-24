// ═══════════════════════════════════════════════════════════════════
// AETHER — AccretionDisk Component  (FIXED + OPTIMIZED)
// Reduced to 25,000 particles for integrated GPU performance.
// All attribute/uniform names corrected. Shader is self-contained.
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../store/simulationStore';

// ── Vertex Shader ─────────────────────────────────────────────────
const DISK_VERT = /* glsl */`
  attribute float aRadius;
  attribute float aAngle0;
  attribute float aOmega;
  attribute float aHeight;
  attribute float aSize;
  attribute vec3  aColor;

  varying float vRadius;
  varying float vAngle;
  varying float vNormRadius;
  varying vec3  vColor;

  uniform float uTime;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform float uSimSpeed;

  void main() {
    float angle = aAngle0 + aOmega * uTime * uSimSpeed;
    vAngle      = angle;
    vRadius     = aRadius;
    vNormRadius = (aRadius - uInnerRadius) / max(uOuterRadius - uInnerRadius, 0.001);
    vColor      = aColor;

    float x = aRadius * cos(angle);
    float z = aRadius * sin(angle);
    float y = aHeight;

    vec4 mvPos  = modelViewMatrix * vec4(x, y, z, 1.0);
    gl_PointSize = aSize * (250.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`;

// ── Fragment Shader ───────────────────────────────────────────────
const DISK_FRAG = /* glsl */`
  varying float vRadius;
  varying float vAngle;
  varying float vNormRadius;
  varying vec3  vColor;

  uniform float uTime;
  uniform float uBrightness;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform float uDensity;

  void main() {
    vec2  uv = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(uv, uv);
    if (r2 > 1.0) discard;

    float innerFade = smoothstep(uInnerRadius, uInnerRadius * 1.25, vRadius);
    float outerFade = 1.0 - smoothstep(uOuterRadius * 0.6, uOuterRadius * 0.9, vRadius);
    float mask = innerFade * outerFade;

    // Doppler: approaching side (cos ~1) is brighter
    float dopplerCos = cos(vAngle - uTime * 0.4);
    float doppler    = 0.4 + 0.6 * max(0.0, dopplerCos);
    float boost      = doppler * doppler;

    float softness = 1.0 - r2;
    float alpha    = mask * softness * uDensity * boost * uBrightness * 0.30;

    // White-hot inner glow
    float innerGlow = (1.0 - vNormRadius) * (1.0 - vNormRadius);
    vec3  col       = mix(vColor, vec3(1.0, 0.95, 0.82), innerGlow * 0.5);
    col *= boost;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

// ── Blackbody colour (temperature K → RGB) ────────────────────────
function blackbodyRGB(T) {
  let r, g, b;
  if (T < 6504) {
    r = 1.0;
    g = Math.max(0, Math.min(1, (99.47 * Math.log(T / 100) - 161.12) / 255));
    b = T <= 1900 ? 0 : Math.max(0, Math.min(1, (138.52 * Math.log(T / 100 - 10) - 305.04) / 255));
  } else {
    r = Math.max(0, Math.min(1, (329.70 * Math.pow(T / 100 - 60, -0.133)) / 255));
    g = Math.max(0, Math.min(1, (288.12 * Math.pow(T / 100 - 60, -0.076)) / 255));
    b = 1.0;
  }
  return [r, g, b];
}

function diskTemp(r, rIn, T0) {
  return T0 * Math.pow(Math.max(rIn / r, 0.01), 0.75);
}

// ── Component ─────────────────────────────────────────────────────
export default function AccretionDisk() {
  const matRef = useRef(null);
  const { params } = useSimulationStore();

  const PARTICLE_COUNT = 25_000;   // optimized for integrated GPU
  const SCENE_INNER    = 14;
  const SCENE_OUTER    = 75;

  const geometry = useMemo(() => {
    const radius  = new Float32Array(PARTICLE_COUNT);
    const angle0  = new Float32Array(PARTICLE_COUNT);
    const omega   = new Float32Array(PARTICLE_COUNT);
    const height  = new Float32Array(PARTICLE_COUNT);
    const size    = new Float32Array(PARTICLE_COUNT);
    const colors  = new Float32Array(PARTICLE_COUNT * 3);
    const dummy   = new Float32Array(PARTICLE_COUNT * 3); // required position attr

    const T_inner = params.diskTemperatureK || 1e7;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const u  = Math.random();
      const r  = SCENE_INNER * Math.pow(SCENE_OUTER / SCENE_INNER, u * u);
      radius[i]  = r;
      angle0[i]  = Math.random() * Math.PI * 2;
      omega[i]   = 0.28 / Math.pow(r / SCENE_INNER, 1.5);

      const H = r * 0.035;
      height[i] = (Math.random() - 0.5) * 2 * H;
      size[i]   = 1.0 + (r / SCENE_OUTER) * 2.5;

      const T = diskTemp(r, SCENE_INNER, T_inner);
      const [cr, cg, cb] = blackbodyRGB(Math.min(T, 40000));
      colors[i * 3]     = cr;
      colors[i * 3 + 1] = cg;
      colors[i * 3 + 2] = cb;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(dummy, 3));
    geo.setAttribute('aRadius',  new THREE.BufferAttribute(radius, 1));
    geo.setAttribute('aAngle0',  new THREE.BufferAttribute(angle0, 1));
    geo.setAttribute('aOmega',   new THREE.BufferAttribute(omega, 1));
    geo.setAttribute('aHeight',  new THREE.BufferAttribute(height, 1));
    geo.setAttribute('aSize',    new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aColor',   new THREE.BufferAttribute(colors, 3));
    // Explicit bounding sphere so frustum culling works correctly
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), SCENE_OUTER + 20);
    return geo;
  }, [params.diskTemperatureK]);

  const uniforms = useMemo(() => ({
    uTime:        { value: 0 },
    uInnerRadius: { value: SCENE_INNER },
    uOuterRadius: { value: SCENE_OUTER },
    uSimSpeed:    { value: 1.0 },
    uBrightness:  { value: 1.0 },
    uDensity:     { value: 0.7 },
  }), []);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    const u = matRef.current.uniforms;
    u.uTime.value       = clock.getElapsedTime();
    u.uSimSpeed.value   = params.simulationSpeed   ?? 1.0;
    u.uBrightness.value = params.diskBrightness    ?? 1.0;
    u.uDensity.value    = params.diskDensity       ?? 0.7;
  });

  if (!params.diskEnabled) return null;

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={DISK_VERT}
        fragmentShader={DISK_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
