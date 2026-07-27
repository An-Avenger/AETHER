// ═══════════════════════════════════════════════════════════════════
// AETHER — Galaxies Component
// Renders distant spiral and elliptical galaxies using particle systems
// Integrates with gravitational lensing
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../../store/simulationStore';

// ── Vertex Shader ─────────────────────────────────────────────────
const GALAXY_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aColor;
  attribute float aAlpha;

  varying vec3  vColor;
  varying float vAlpha;

  uniform float uTime;
  uniform float uLensingStrength;
  uniform float uBHRadius;
  uniform vec3  uBHPosition;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec3 pos = position;

    // Apply slow global rotation based on time (galaxies rotate very slowly)
    // Actually, to save performance we won't rotate the galaxy vertex by vertex, 
    // we just let it be static or rotate the entire group.

    // Gravitational Lensing
    vec3 toBH  = uBHPosition - pos;
    float dist = length(toBH);
    float lensR = uBHRadius * 4.0;

    if (dist < lensR && dist > 0.01 && uLensingStrength > 0.0) {
      float d = uLensingStrength * (lensR * lensR) / (dist * dist) * 0.5;
      pos -= normalize(toBH) * d;
    }

    if (dist < uBHRadius * 0.9) {
      gl_PointSize = 0.0;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      return;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (800.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`;

// ── Fragment Shader ───────────────────────────────────────────────
const GALAXY_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    // Soft particle
    float alpha = exp(-r * 3.0) * vAlpha;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

// ── Galaxy Definitions ────────────────────────────────────────────
// We define a few distinct galaxies far away.
const GALAXY_DEFS = [
  { center: [1200, 400, -2000],  rotation: [0.2, 0.5, 0], coreColor: [1.0, 0.9, 0.7], armColor: [0.2, 0.5, 1.0], size: 400, arms: 2, count: 15000 },
  { center: [-1800, -800, -1500], rotation: [1.1, -0.4, 0.5], coreColor: [1.0, 0.8, 0.6], armColor: [0.8, 0.3, 0.4], size: 250, arms: 4, count: 10000 },
  { center: [500, -1200, -2500], rotation: [-0.5, 0.8, 0.1], coreColor: [0.9, 0.95, 1.0], armColor: [0.4, 0.1, 0.8], size: 600, arms: 3, count: 20000 },
  { center: [-800, 1500, -2200], rotation: [0.8, -0.2, 0.8], coreColor: [1.0, 1.0, 0.8], armColor: [0.1, 0.6, 0.6], size: 300, arms: 2, count: 12000 },
];

// ── Component ─────────────────────────────────────────────────────
export default function Galaxies() {
  const matRef = useRef(null);
  const backgroundQuality = useSimulationStore(state => state.params.backgroundQuality);
  const lensingStrength = useSimulationStore(state => state.params.lensingStrength ?? 1.0);

  const geometry = useMemo(() => {
    let totalParticles = 0;
    // Scale count based on quality
    const qMult = backgroundQuality === 'ultra' ? 1.5 : backgroundQuality === 'high' ? 1.0 : backgroundQuality === 'medium' ? 0.6 : 0.3;
    
    GALAXY_DEFS.forEach(def => {
      totalParticles += Math.floor(def.count * qMult);
    });

    const positions = new Float32Array(totalParticles * 3);
    const colors    = new Float32Array(totalParticles * 3);
    const sizes     = new Float32Array(totalParticles);
    const alphas    = new Float32Array(totalParticles);

    let idx = 0;
    GALAXY_DEFS.forEach(def => {
      const pCount = Math.floor(def.count * qMult);
      
      // We build the galaxy in local space then translate/rotate it
      const euler = new THREE.Euler(...def.rotation);
      const vec = new THREE.Vector3();

      for (let i = 0; i < pCount; i++) {
        // Distribution: more particles near center
        const r = Math.pow(Math.random(), 2.0) * def.size;
        
        // Pick an arm
        const armIndex = i % def.arms;
        const armOffset = (Math.PI * 2 / def.arms) * armIndex;
        
        // Spiral twist
        const twist = r * 0.015; 
        const theta = armOffset + twist + (Math.random() - 0.5) * 1.5; // add scatter

        // Height (disk thickness)
        const hScale = def.size * 0.1 * Math.exp(-r / (def.size * 0.2)); 
        const y = (Math.random() - 0.5) * hScale * 2;

        vec.set(r * Math.cos(theta), y, r * Math.sin(theta));
        
        // Add some random spherical bulge in the center
        if (r < def.size * 0.15) {
          vec.x += (Math.random() - 0.5) * def.size * 0.2;
          vec.y += (Math.random() - 0.5) * def.size * 0.2;
          vec.z += (Math.random() - 0.5) * def.size * 0.2;
        }

        // Apply rotation and translation
        vec.applyEuler(euler);
        vec.x += def.center[0];
        vec.y += def.center[1];
        vec.z += def.center[2];

        positions[idx * 3]     = vec.x;
        positions[idx * 3 + 1] = vec.y;
        positions[idx * 3 + 2] = vec.z;

        // Color interpolation based on radius
        const mix = Math.min(r / (def.size * 0.6), 1.0);
        // Add noise to color mix
        const noisyMix = Math.min(Math.max(mix + (Math.random() - 0.5) * 0.3, 0.0), 1.0);
        
        colors[idx * 3]     = def.coreColor[0] * (1 - noisyMix) + def.armColor[0] * noisyMix;
        colors[idx * 3 + 1] = def.coreColor[1] * (1 - noisyMix) + def.armColor[1] * noisyMix;
        colors[idx * 3 + 2] = def.coreColor[2] * (1 - noisyMix) + def.armColor[2] * noisyMix;

        // Size and alpha - reduced size to prevent fill-rate issues
        sizes[idx] = 2.0 + Math.random() * 6.0;
        alphas[idx] = 0.2 + Math.random() * 0.6;

        idx++;
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor',   new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize',    new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha',   new THREE.BufferAttribute(alphas, 1));
    return geo;
  }, [backgroundQuality]);

  const uniforms = useMemo(() => ({
    uTime:            { value: 0 },
    uLensingStrength: { value: lensingStrength },
    uBHRadius:        { value: 14 },
    uBHPosition:      { value: new THREE.Vector3(0, 0, 0) },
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
        vertexShader={GALAXY_VERT}
        fragmentShader={GALAXY_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
