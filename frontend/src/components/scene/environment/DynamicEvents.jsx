// ═══════════════════════════════════════════════════════════════════
// AETHER — Dynamic Events Component
// Handles transient cosmic events (flashes, comets) using an instanced
// mesh or particle system that triggers based on time.
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../../store/simulationStore';

// We will use a small point cloud that periodically flashes in random distant locations.
const EVENTS_VERT = /* glsl */`
  attribute float aDelay;
  attribute vec3  aColor;

  varying vec3  vColor;
  varying float vAlpha;

  uniform float uTime;
  uniform float uLensingStrength;
  uniform float uBHRadius;
  uniform vec3  uBHPosition;

  void main() {
    vColor = aColor;
    vec3 pos = position;
    
    // An event triggers every ~15 seconds. If (uTime - aDelay) % 15 is small, it flashes.
    float cycle = mod(uTime + aDelay, 15.0);
    
    // Quick flash and slow fade
    if (cycle < 0.1) {
      vAlpha = cycle / 0.1; 
    } else if (cycle < 4.0) {
      vAlpha = 1.0 - ((cycle - 0.1) / 3.9);
    } else {
      vAlpha = 0.0;
    }

    // Lensing
    vec3 toBH  = uBHPosition - pos;
    float dist = length(toBH);
    float lensR = uBHRadius * 4.0;

    if (dist < lensR && dist > 0.01 && uLensingStrength > 0.0) {
      float d = uLensingStrength * (lensR * lensR) / (dist * dist) * 0.5;
      pos -= normalize(toBH) * d;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = 100.0 * (500.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`;

const EVENTS_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.0) discard;
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    // Bright core, soft edge
    float alpha = exp(-r * 8.0) * vAlpha;
    gl_FragColor = vec4(vColor * 3.0, alpha); // HDR boost
  }
`;

export default function DynamicEvents() {
  const matRef = useRef(null);
  const backgroundQuality = useSimulationStore(state => state.params.backgroundQuality);
  const lensingStrength = useSimulationStore(state => state.params.lensingStrength ?? 1.0);

  const geometry = useMemo(() => {
    // We only need a handful of events scattered around
    const count = 30; 
    const radius = 2500;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const delays = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);

      positions[i * 3]     = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      // Random vibrant colors (Gamma ray bursts / supernovae)
      const r = Math.random();
      if (r < 0.33) {
        colors[i * 3] = 0.1; colors[i * 3 + 1] = 0.5; colors[i * 3 + 2] = 1.0; // Blue
      } else if (r < 0.66) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.2; colors[i * 3 + 2] = 0.2; // Red
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0; // White
      }

      delays[i] = Math.random() * 100.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));
    return geo;
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uLensingStrength: { value: lensingStrength },
    uBHRadius: { value: 14 },
    uBHPosition: { value: new THREE.Vector3(0, 0, 0) },
  }), []);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = clock.getElapsedTime();
    matRef.current.uniforms.uLensingStrength.value = lensingStrength;
  });

  if (backgroundQuality === 'low') return null;

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={EVENTS_VERT}
        fragmentShader={EVENTS_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
