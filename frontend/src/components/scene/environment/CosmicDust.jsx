// ═══════════════════════════════════════════════════════════════════
// AETHER — Cosmic Dust Component
// Sparse, large, highly transparent particles floating closer to the camera
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../../store/simulationStore';

const DUST_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aVelocity;
  attribute float aAlpha;
  
  varying float vAlpha;

  uniform float uTime;
  uniform float uLensingStrength;
  uniform float uBHRadius;
  uniform vec3  uBHPosition;

  void main() {
    vec3 pos = position;

    // Dust slowly drifts
    pos += aVelocity * uTime * 5.0;

    // Wrap around space (simple periodic boundary)
    float bounds = 1500.0;
    pos = mod(pos + bounds, bounds * 2.0) - bounds;

    // Fade based on distance to center to avoid hard pop-in at boundaries
    float distToCenter = length(pos);
    vAlpha = aAlpha * smoothstep(bounds, bounds * 0.5, distToCenter);

    // Gravitational Lensing
    vec3 toBH  = uBHPosition - pos;
    float dist = length(toBH);
    float lensR = uBHRadius * 4.0;

    if (dist < lensR && dist > 0.01 && uLensingStrength > 0.0) {
      float d = uLensingStrength * (lensR * lensR) / (dist * dist) * 0.5;
      pos -= normalize(toBH) * d;
    }

    if (dist < uBHRadius * 1.5) {
      gl_PointSize = 0.0;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      return;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (500.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`;

const DUST_FRAG = /* glsl */`
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    float alpha = exp(-r * 2.0) * vAlpha;
    // Dark blueish/purple subtle dust
    gl_FragColor = vec4(0.1, 0.15, 0.3, alpha);
  }
`;

export default function CosmicDust() {
  const matRef = useRef(null);
  const backgroundQuality = useSimulationStore(state => state.params.backgroundQuality);
  const lensingStrength = useSimulationStore(state => state.params.lensingStrength ?? 1.0);

  const geometry = useMemo(() => {
    const qMult = backgroundQuality === 'ultra' ? 1.5 : backgroundQuality === 'high' ? 1.0 : backgroundQuality === 'medium' ? 0.6 : 0.3;
    const count = Math.floor(500 * qMult);
    const bounds = 1500;

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * bounds * 2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * bounds * 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * bounds * 2;

      velocities[i * 3]     = (Math.random() - 0.5) * 0.2;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.2;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.2;

      sizes[i] = 20 + Math.random() * 40; // much smaller
      alphas[i] = 0.05 + Math.random() * 0.1; // slightly more visible
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    return geo;
  }, [backgroundQuality]);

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

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={DUST_VERT}
        fragmentShader={DUST_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
