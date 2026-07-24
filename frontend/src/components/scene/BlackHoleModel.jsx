// ═══════════════════════════════════════════════════════════════════
// AETHER — Black Hole Model  (FIXED)
// - Removed illegal try/catch around hooks
// - Procedural geometry only (GLB support via separate loader child)
// - Correct shader uniform structure
// - Photon ring + rim glow fully working
// ═══════════════════════════════════════════════════════════════════

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import * as THREE from 'three';

// ── Rim Glow Shader ───────────────────────────────────────────────
const GLOW_VERT = /* glsl */`
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vNormal  = normalize(normalMatrix * normal);
    vec4 mv  = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const GLOW_FRAG = /* glsl */`
  varying vec3 vNormal;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform vec3  uColor;
  uniform float uIntensity;
  uniform float uPower;

  void main() {
    float rim    = 1.0 - max(0.0, dot(vNormal, vViewDir));
    float glow   = pow(rim, uPower);
    float pulse  = 0.88 + 0.12 * sin(uTime * 1.6);
    vec3  col    = uColor * glow * uIntensity * pulse;
    gl_FragColor = vec4(col, glow * 0.9);
  }
`;

// ── Photon Ring Shader ────────────────────────────────────────────
const RING_VERT = /* glsl */`
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position + normal * (0.018 * sin(uTime * 2.1 + uv.x * 12.566));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const RING_FRAG = /* glsl */`
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3  uColor;

  void main() {
    float v    = abs(vUv.y - 0.5) * 2.0;
    float ring = pow(smoothstep(1.0, 0.0, v), 3.0);
    float brt  = 0.7 + 0.3 * sin(vUv.x * 6.283 * 3.0 + uTime);
    float p    = 0.85 + 0.15 * sin(uTime * 1.2);
    gl_FragColor = vec4(uColor * ring * brt * p, ring * brt * 0.88);
  }
`;

// ── Photon Sphere Ring ────────────────────────────────────────────
function PhotonRing({ bhRadius }) {
  const matRef   = useRef(null);
  const ringR    = bhRadius * 1.5;
  const uniforms = {
    uTime:  { value: 0 },
    uColor: { value: new THREE.Color(0.0, 0.88, 1.0) },
  };
  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.getElapsedTime();
  });
  return (
    <group>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[ringR * 1.04, ringR * 0.012, 8, 128]} />
        <meshBasicMaterial color="#00b4d8" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[ringR * 1.12, ringR * 0.008, 6, 96]} />
        <meshBasicMaterial color="#b44dff" transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[ringR, ringR * 0.013, 6, 96]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={RING_VERT}
          fragmentShader={RING_FRAG}
          uniforms={uniforms}
          transparent depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

// ── Event Horizon Glow Sphere ─────────────────────────────────────
function EHGlow({ bhRadius, color, intensity, power, scale = 1.08 }) {
  const matRef   = useRef(null);
  const uniforms = {
    uTime:      { value: 0 },
    uColor:     { value: new THREE.Color(...color) },
    uIntensity: { value: intensity },
    uPower:     { value: power },
  };
  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.getElapsedTime();
  });
  return (
    <Sphere args={[bhRadius * scale, 32, 32]}>
      <shaderMaterial
        ref={matRef}
        vertexShader={GLOW_VERT}
        fragmentShader={GLOW_FRAG}
        uniforms={uniforms}
        transparent depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.BackSide}
      />
    </Sphere>
  );
}

// ── Main Component ────────────────────────────────────────────────
const BH_RADIUS = 12;

export default function BlackHoleModel() {
  return (
    <group name="black-hole">
      {/* Outermost diffuse glow */}
      <EHGlow bhRadius={BH_RADIUS} color={[0.04, 0.35, 0.85]} intensity={1.0} power={1.8} scale={1.45} />

      {/* Inner event horizon rim glow */}
      <EHGlow bhRadius={BH_RADIUS} color={[0.0, 0.72, 1.0]} intensity={2.8} power={3.8} scale={1.10} />

      {/* Photon sphere torus */}
      <PhotonRing bhRadius={BH_RADIUS} />

      {/* Deep core with subtle pulse */}
      <Sphere args={[BH_RADIUS * 0.96, 48, 48]}>
        <meshBasicMaterial color={0x02040b} />
      </Sphere>

      {/* Perfect black event horizon sphere */}
      <Sphere args={[BH_RADIUS, 48, 48]}>
        <meshBasicMaterial color={0x000000} />
      </Sphere>
    </group>
  );
}
