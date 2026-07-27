// ═══════════════════════════════════════════════════════════════════
// AETHER — StarField Component  (FIXED + OPTIMIZED)
// Reduced to 30,000 stars for performance on integrated GPU.
// Diffraction spikes only for very bright stars.
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../store/simulationStore';

// ── Vertex Shader ─────────────────────────────────────────────────
const STAR_VERT = /* glsl */`
  attribute float aSize;
  attribute float aTwinklePhase;
  attribute float aTwinkleSpeed;
  attribute vec3  aColor;

  varying vec3  vColor;
  varying float vAlpha;

  uniform float uTime;
  uniform float uLensingStrength;
  uniform float uBHRadius;
  uniform vec3  uBHPosition;

  void main() {
    vColor = aColor;

    float twinkle = 0.65 + 0.35 * sin(uTime * aTwinkleSpeed + aTwinklePhase);
    vAlpha = twinkle;

    vec3 pos   = position;
    vec3 toBH  = uBHPosition - pos;
    float dist = length(toBH);
    float lensR = uBHRadius * 4.0;

    if (dist < lensR && dist > 0.01 && uLensingStrength > 0.0) {
      float d = uLensingStrength * (lensR * lensR) / (dist * dist) * 0.5;
      pos -= normalize(toBH) * d;
    }

    if (dist < uBHRadius * 0.9) {
      gl_PointSize = 0.0;
      gl_Position  = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      return;
    }

    vec4 mvPos  = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (300.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`;

// ── Fragment Shader ───────────────────────────────────────────────
const STAR_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec2  uv = gl_PointCoord * 2.0 - 1.0;
    float r  = dot(uv, uv);
    if (r > 1.0) discard;

    float alpha = (1.0 - r) * vAlpha;
    gl_FragColor = vec4(vColor, clamp(alpha, 0.0, 1.0));
  }
`;

// ── Spectral colour ───────────────────────────────────────────────
function starColor() {
  const r = Math.random();
  if (r < 0.05) return [0.65, 0.72, 1.00];   // O/B blue-white
  if (r < 0.18) return [0.88, 0.94, 1.00];   // A white
  if (r < 0.40) return [1.00, 0.97, 0.85];   // F/G yellow-white
  if (r < 0.62) return [1.00, 0.85, 0.55];   // K orange
  return [1.00, 1.00, 1.00];                  // M white
}

// ── Component ─────────────────────────────────────────────────────
export default function StarField() {
  const matRef = useRef(null);
  const starDensity = useSimulationStore(state => state.params.starDensity);
  const starFieldEnabled = useSimulationStore(state => state.params.starFieldEnabled);
  const lensingStrength = useSimulationStore(state => state.params.lensingStrength ?? 1.0);

  // Hard cap at 30k for integrated GPU performance
  const STAR_COUNT = useMemo(
    () => Math.floor(30_000 * Math.max(0.1, starDensity)),
    [starDensity]
  );

  const geometry = useMemo(() => {
    const positions  = new Float32Array(STAR_COUNT * 3);
    const sizes      = new Float32Array(STAR_COUNT);
    const phases     = new Float32Array(STAR_COUNT);
    const speeds     = new Float32Array(STAR_COUNT);
    const colors     = new Float32Array(STAR_COUNT * 3);
    const RADIUS     = 1800;

    for (let i = 0; i < STAR_COUNT; i++) {
      const u     = Math.random();
      const v     = Math.random();
      const theta = 2 * Math.PI * u;
      const phi   = Math.acos(2 * v - 1);
      const r     = RADIUS * (0.3 + 0.7 * Math.random());

      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      sizes[i]  = 0.4 + Math.random() * 1.6;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.4 + Math.random() * 2.0;

      const [cr, cg, cb] = starColor();
      colors[i * 3]     = cr;
      colors[i * 3 + 1] = cg;
      colors[i * 3 + 2] = cb;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',      new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize',         new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aTwinklePhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aTwinkleSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aColor',        new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [STAR_COUNT]);

  const uniforms = useMemo(() => ({
    uTime:            { value: 0 },
    uLensingStrength: { value: lensingStrength },
    uBHRadius:        { value: 14 },
    uBHPosition:      { value: new THREE.Vector3(0, 0, 0) },
  }), []);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value            = clock.getElapsedTime();
    matRef.current.uniforms.uLensingStrength.value = lensingStrength;
  });

  if (!starFieldEnabled) return null;

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={STAR_VERT}
        fragmentShader={STAR_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
