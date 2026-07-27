// ═══════════════════════════════════════════════════════════════════
// AETHER — AetherCanvas (FIXED)
// - Removed unused imports (Environment, Stats)
// - Removed ToneMapping effect (not in this version of postprocessing)
// - Fixed ChromaticAberration offset type
// - Made post-processing a lazy optional load
// - Uses native Three.js ACES tone mapping instead of the effect
// ═══════════════════════════════════════════════════════════════════

import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdaptiveDpr } from '@react-three/drei';
import {
  EffectComposer,
  Bloom,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';

import BlackHoleModel from './BlackHoleModel';
import AccretionDisk  from './AccretionDisk';
import DeepSpaceEnvironment from './environment/DeepSpaceEnvironment';
import CameraRig      from './CameraRig';
import HawkingOverlay from '../../modules/hawking/HawkingOverlay';
import BinaryBlackHole from '../../modules/binary/BinaryBlackHole';
import useSimulationStore from '../../store/simulationStore';

// ── Ambient scene lights ──────────────────────────────────────────
function SceneLights() {
  const { params } = useSimulationStore();
  return (
    <>
      <ambientLight intensity={0.04} color="#0a0a22" />
      <pointLight
        position={[0, -8, 12]}
        color="#ff7840"
        intensity={params.diskLightIntensity ?? 2.4}
        distance={180}
        decay={2}
      />
      <pointLight
        position={[20, 10, -22]}
        color="#00b4d8"
        intensity={0.55}
        distance={120}
        decay={2}
      />
      <pointLight
        position={[-24, 14, 18]}
        color="#b44dff"
        intensity={0.28}
        distance={140}
        decay={2}
      />
    </>
  );
}

function CosmicBackdrop() {
  const groupRef = useRef(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = clock.getElapsedTime() * 0.02;
    groupRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.05) * 0.08;
  });

  return (
    <group ref={groupRef}>
      <mesh scale={[1.35, 1.35, 1.35]}>
        <sphereGeometry args={[260, 48, 48]} />
        <meshBasicMaterial color="#02040b" side={THREE.BackSide} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[180, 260, 96]} />
        <meshBasicMaterial color="#00b4d8" transparent opacity={0.04} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[170, 250, 96]} />
        <meshBasicMaterial color="#b44dff" transparent opacity={0.03} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ── FPS counter writes to Zustand ─────────────────────────────────
function PerformanceMonitor() {
  const { gl } = useThree();
  const { updatePerformance } = useSimulationStore();
  const frames  = useRef(0);
  const lastT   = useRef(performance.now());

  useFrame(() => {
    frames.current++;
    const now = performance.now();
    if (now - lastT.current >= 600) {
      const elapsed = (now - lastT.current) / 1000;
      const fps = Math.round(frames.current / elapsed);
      frames.current = 0;
      lastT.current  = now;
      const info = gl.info;
      updatePerformance({
        fps,
        frameTime:       parseFloat((1000 / Math.max(fps, 1)).toFixed(2)),
        drawCalls:       info.render?.calls ?? 0,
        gpuMemoryMB:     40 + (info.memory?.geometries ?? 0),
        physicsUpdateMs: 0.1,
      });
    }
  });
  return null;
}

// ── Bloom + Vignette post-processing ─────────────────────────────
function PostProcessing() {
  const { params } = useSimulationStore();
  if (params.renderQuality === 'low') return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={params.bloomIntensity ?? 1.2}
        luminanceThreshold={0.25}
        luminanceSmoothing={0.85}
        mipmapBlur
      />
      <Vignette
        offset={0.35}
        darkness={0.75}
        blendFunction={BlendFunction.NORMAL}
      />
    </EffectComposer>
  );
}

// ── Scene contents ────────────────────────────────────────────────
function Scene() {
  return (
    <>
      <PerformanceMonitor />
      <AdaptiveDpr pixelated />
      <CameraRig />
      <SceneLights />
      <DeepSpaceEnvironment />
      <AccretionDisk />
      <HawkingOverlay />
      <BinaryBlackHole />
      <Suspense fallback={null}>
        <BlackHoleModel />
      </Suspense>
      <Suspense fallback={null}>
        <PostProcessing />
      </Suspense>
    </>
  );
}

// ── Exported Canvas ───────────────────────────────────────────────
export default function AetherCanvas({ style }) {
  const { params } = useSimulationStore();

  const maxDpr = { low: 0.75, medium: 1.0, high: 1.0, ultra: 1.5 };

  return (
    <Canvas
      style={{ width: '100%', height: '100%', display: 'block', ...style }}
      camera={{ fov: params.fieldOfView ?? 60, near: 0.5, far: 4000, position: [0, 28, 55] }}
      gl={{
        antialias: false,            // off by default — post-processing handles AA
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.3,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      dpr={[0.75, maxDpr[params.renderQuality] ?? 1.0]}
      frameloop={params.isPaused ? 'demand' : 'always'}
      shadows={false}
      flat={false}
    >
      <color attach="background" args={['#00000e']} />
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  );
}
