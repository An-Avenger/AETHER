// ═══════════════════════════════════════════════════════════════════
// AETHER — Volumetric Nebula Component
// Points-based sprite clouds with additive blending,
// animated drift, and rich color variety
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../store/simulationStore';

// ── Vertex Shader ─────────────────────────────────────────────────
const NEBULA_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aColor;
  attribute float aOpacity;

  varying vec3  vColor;
  varying float vOpacity;

  uniform float uTime;

  void main() {
    vColor   = aColor;
    vOpacity = aOpacity;

    vec3 pos = position;

    // Slow organic drift based on position hash
    float t = uTime * 0.008;
    pos.x += sin(t + position.z * 0.002) * 12.0;
    pos.y += cos(t * 1.3 + position.x * 0.002) * 8.0;
    pos.z += sin(t * 0.7 + position.y * 0.002) * 10.0;

    vec4 mvPos  = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (600.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`;

// ── Fragment Shader ───────────────────────────────────────────────
const NEBULA_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vOpacity;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    // Soft Gaussian cloud blob
    float alpha = exp(-r * 1.8) * vOpacity;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

// ── Nebula cloud regions ──────────────────────────────────────────
const CLOUDS = [
  { center: [-400, 100, -700],  color: [0.18, 0.05, 0.45], size: 150, count: 500 },
  { center: [500, -100, -800],  color: [0.05, 0.20, 0.50], size: 170, count: 600 },
  { center: [-350, -200, -900], color: [0.40, 0.08, 0.18], size: 140, count: 400 },
  { center: [200, 300, -600],   color: [0.10, 0.30, 0.30], size: 100, count: 300 },
  { center: [100, -400, -1000], color: [0.25, 0.10, 0.35], size: 160, count: 500 },
  { center: [350, -280, -650],  color: [0.10, 0.15, 0.40], size: 120, count: 400 },
];

const TOTAL = CLOUDS.reduce((s, c) => s + c.count, 0);

// ── Component ─────────────────────────────────────────────────────
export default function Nebula() {
  const matRef = useRef(null);
  const nebulaEnabled = useSimulationStore(state => state.params.nebulaEnabled);

  const geometry = useMemo(() => {
    const positions = new Float32Array(TOTAL * 3);
    const sizes     = new Float32Array(TOTAL);
    const colors    = new Float32Array(TOTAL * 3);
    const opacities = new Float32Array(TOTAL);

    let i = 0;
    CLOUDS.forEach(({ center, color, size, count }) => {
      for (let n = 0; n < count; n++) {
        // Gaussian spread around cloud center
        const spread = size * 0.5;
        positions[i * 3]     = center[0] + (Math.random() - 0.5) * spread * 2;
        positions[i * 3 + 1] = center[1] + (Math.random() - 0.5) * spread;
        positions[i * 3 + 2] = center[2] + (Math.random() - 0.5) * spread * 1.5;

        sizes[i] = 20 + Math.random() * 60;

        colors[i * 3]     = color[0] + (Math.random() - 0.5) * 0.06;
        colors[i * 3 + 1] = color[1] + (Math.random() - 0.5) * 0.06;
        colors[i * 3 + 2] = color[2] + (Math.random() - 0.5) * 0.06;

        opacities[i] = 0.05 + Math.random() * 0.10;
        i++;
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize',    new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aColor',   new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));
    return geo;
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
  }), []);

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  if (!nebulaEnabled) return null;

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={NEBULA_VERT}
        fragmentShader={NEBULA_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
