// ═══════════════════════════════════════════════════════════════════
// AETHER — Pulsar Component
// A dense rotating neutron star with relativistic beams
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../../store/simulationStore';

const PULSAR_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aColor;
  attribute float aType; // 0 for core, 1 for jet

  varying vec3  vColor;
  varying float vAlpha;
  varying float vType;

  uniform float uTime;
  uniform float uLensingStrength;
  uniform float uBHRadius;
  uniform vec3  uBHPosition;

  // rotation matrix around arbitrary axis (simulating spinning jet)
  mat3 rotationMatrix(vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    return mat3(
      oc * axis.x * axis.x + c,           oc * axis.x * axis.y - axis.z * s,  oc * axis.z * axis.x + axis.y * s,
      oc * axis.x * axis.y + axis.z * s,  oc * axis.y * axis.y + c,           oc * axis.y * axis.z - axis.x * s,
      oc * axis.z * axis.x - axis.y * s,  oc * axis.y * axis.z + axis.x * s,  oc * axis.z * axis.z + c
    );
  }

  void main() {
    vColor = aColor;
    vType = aType;
    vec3 pos = position;
    vec3 center = vec3(-2000.0, 500.0, 1000.0); // Fixed center

    // Rotate jets rapidly
    if (aType > 0.5) {
      vec3 localPos = pos - center;
      // spin axis
      vec3 spinAxis = vec3(0.5, 0.8, 0.2); 
      mat3 rot = rotationMatrix(spinAxis, uTime * 4.0);
      pos = center + rot * localPos;
      
      // Pulse intensity
      vAlpha = 0.5 + 0.5 * sin(uTime * 8.0);
    } else {
      vAlpha = 1.0; // Core is always bright
    }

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

const PULSAR_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vAlpha;
  varying float vType;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    float alpha;
    if (vType < 0.5) {
      // Core: very sharp and bright
      alpha = exp(-r * 6.0);
    } else {
      // Jet: softer, more diffuse
      alpha = exp(-r * 2.5) * vAlpha;
    }
    
    // HDR multiplier for extreme bloom
    gl_FragColor = vec4(vColor * 2.0, alpha);
  }
`;

export default function Pulsar() {
  const matRef = useRef(null);
  const backgroundQuality = useSimulationStore(state => state.params.backgroundQuality);
  const lensingStrength = useSimulationStore(state => state.params.lensingStrength ?? 1.0);

  const geometry = useMemo(() => {
    const qMult = backgroundQuality === 'ultra' ? 1.5 : backgroundQuality === 'high' ? 1.0 : backgroundQuality === 'medium' ? 0.6 : 0.3;
    const jetCount = Math.floor(1500 * qMult);
    const totalCount = jetCount + 50; // +50 for the core

    const center = new THREE.Vector3(-2000, 500, 1000);

    const positions = new Float32Array(totalCount * 3);
    const colors    = new Float32Array(totalCount * 3);
    const sizes     = new Float32Array(totalCount);
    const types     = new Float32Array(totalCount);

    // 1. Generate Core
    for (let i = 0; i < 50; i++) {
      positions[i * 3]     = center.x + (Math.random() - 0.5) * 5;
      positions[i * 3 + 1] = center.y + (Math.random() - 0.5) * 5;
      positions[i * 3 + 2] = center.z + (Math.random() - 0.5) * 5;
      
      colors[i * 3]     = 1.0;
      colors[i * 3 + 1] = 1.0;
      colors[i * 3 + 2] = 1.0;
      
      sizes[i] = 25 + Math.random() * 15;
      types[i] = 0; // core
    }

    // 2. Generate Jets (two opposing cones)
    const jetAxis = new THREE.Vector3(0.3, 1.0, 0.1).normalize();
    const ortho1 = new THREE.Vector3(1, 0, -0.3).normalize();
    const ortho2 = new THREE.Vector3().crossVectors(jetAxis, ortho1).normalize();

    const jetLength = 600;
    
    for (let i = 0; i < jetCount; i++) {
      const idx = 50 + i;
      const isPositive = i % 2 === 0;
      
      // Distance along jet
      const t = Math.pow(Math.random(), 1.5); // more particles near core
      const d = t * jetLength * (isPositive ? 1 : -1);
      
      // Radius of cone at distance d
      const r = Math.abs(d) * 0.1 * Math.random(); 
      const theta = Math.random() * Math.PI * 2;
      
      const px = center.x + jetAxis.x * d + ortho1.x * r * Math.cos(theta) + ortho2.x * r * Math.sin(theta);
      const py = center.y + jetAxis.y * d + ortho1.y * r * Math.cos(theta) + ortho2.y * r * Math.sin(theta);
      const pz = center.z + jetAxis.z * d + ortho1.z * r * Math.cos(theta) + ortho2.z * r * Math.sin(theta);
      
      positions[idx * 3]     = px;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = pz;
      
      // Color fades from white to intense blue at edges
      colors[idx * 3]     = 0.2 + (1-t) * 0.8;
      colors[idx * 3 + 1] = 0.5 + (1-t) * 0.5;
      colors[idx * 3 + 2] = 1.0;
      
      sizes[idx] = 8 + Math.random() * 12;
      types[idx] = 1; // jet
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor',   new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize',    new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aType',    new THREE.BufferAttribute(types, 1));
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
        vertexShader={PULSAR_VERT}
        fragmentShader={PULSAR_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
