// ═══════════════════════════════════════════════════════════════════
// AETHER — Supernova Remnant Component
// Renders an expanding, turbulent shell of glowing plasma
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../../store/simulationStore';

const SN_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aColor;
  attribute float aNoisePhase;

  varying vec3  vColor;
  varying float vAlpha;

  uniform float uTime;
  uniform float uLensingStrength;
  uniform float uBHRadius;
  uniform vec3  uBHPosition;

  void main() {
    vColor = aColor;

    vec3 pos = position;

    // Slow expansion and turbulence
    float expansion = 1.0 + sin(uTime * 0.05 + aNoisePhase) * 0.05;
    pos.x += pos.x * expansion * 0.01;
    pos.y += pos.y * expansion * 0.01;
    pos.z += pos.z * expansion * 0.01;

    // Twinkle / Pulse
    vAlpha = 0.5 + 0.5 * sin(uTime * 0.8 + aNoisePhase);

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
    gl_PointSize = aSize * (500.0 / -mvPos.z);
    gl_Position  = projectionMatrix * mvPos;
  }
`;

const SN_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    float alpha = exp(-r * 2.5) * vAlpha;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

export default function Supernova() {
  const matRef = useRef(null);
  const backgroundQuality = useSimulationStore(state => state.params.backgroundQuality);
  const lensingStrength = useSimulationStore(state => state.params.lensingStrength ?? 1.0);

  const geometry = useMemo(() => {
    // Only spawn one beautiful supernova far away
    const qMult = backgroundQuality === 'ultra' ? 1.5 : backgroundQuality === 'high' ? 1.0 : backgroundQuality === 'medium' ? 0.6 : 0.3;
    const count = Math.floor(4000 * qMult);
    
    const center = new THREE.Vector3(1500, -1000, 1800);
    const radius = 350;

    const positions = new Float32Array(count * 3);
    const colors    = new Float32Array(count * 3);
    const sizes     = new Float32Array(count);
    const phases    = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Shell distribution: mostly on a sphere surface, with some inner fill
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      
      // mostly outer shell (radius * 0.8 to 1.0), but some inner filaments
      let r = radius * (Math.pow(Math.random(), 0.3)); 

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      // Noise displacement to make it irregular
      const nx = (Math.random() - 0.5) * 50;
      const ny = (Math.random() - 0.5) * 50;
      const nz = (Math.random() - 0.5) * 50;

      positions[i * 3]     = center.x + x + nx;
      positions[i * 3 + 1] = center.y + y + ny;
      positions[i * 3 + 2] = center.z + z + nz;

      // Color mapping: outer is red/pink, inner is blue/white
      const normalizedR = r / radius;
      let col;
      if (normalizedR > 0.8) {
        col = new THREE.Color(0xff2255); // Red/Pink
      } else if (normalizedR > 0.5) {
        col = new THREE.Color(0xaa44ff); // Purple
      } else {
        col = new THREE.Color(0x44ccff); // Cyan/Blue
      }
      
      // slightly randomize
      col.offsetHSL((Math.random() - 0.5) * 0.1, 0, (Math.random() - 0.5) * 0.2);

      colors[i * 3]     = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = 10 + Math.random() * 20;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor',   new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize',    new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aNoisePhase', new THREE.BufferAttribute(phases, 1));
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
        vertexShader={SN_VERT}
        fragmentShader={SN_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
