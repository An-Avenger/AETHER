// ═══════════════════════════════════════════════════════════════════
// AETHER — Hawking Radiation Overlay
// R3F component that renders virtual particle pairs evaporating.
// Gated by features.hawking flag (wrapper pattern to obey Rules of Hooks).
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';

const PARTICLE_COUNT = 800;
const VISUAL_RADIUS = 1.0;

function HawkingParticles() {
  const { params } = useSimulationStore();
  const pointsRef = useRef();
  const materialRef = useRef();

  const [positions, velocities, lifetimes] = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const vel = new Float32Array(PARTICLE_COUNT * 3);
    const life = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = Math.sin(phi) * Math.cos(theta);
      const y = Math.sin(phi) * Math.sin(theta);
      const z = Math.cos(phi);

      pos[i * 3] = x * VISUAL_RADIUS;
      pos[i * 3 + 1] = y * VISUAL_RADIUS;
      pos[i * 3 + 2] = z * VISUAL_RADIUS;

      vel[i * 3] = x * (0.5 + Math.random() * 1.5);
      vel[i * 3 + 1] = y * (0.5 + Math.random() * 1.5);
      vel[i * 3 + 2] = z * (0.5 + Math.random() * 1.5);

      life[i] = Math.random();
    }
    return [pos, vel, life];
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const pos = pointsRef.current.geometry.attributes.position.array;
    const dt = delta * Math.max(0.1, params.simulationSpeed);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      lifetimes[i] -= dt * 0.5;

      if (lifetimes[i] < 0) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        pos[i * 3] = Math.sin(phi) * Math.cos(theta) * VISUAL_RADIUS;
        pos[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * VISUAL_RADIUS;
        pos[i * 3 + 2] = Math.cos(phi) * VISUAL_RADIUS;
        lifetimes[i] = 1.0;
      } else {
        pos[i * 3] += velocities[i * 3] * dt;
        pos[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        pos[i * 3 + 2] += velocities[i * 3 + 2] * dt;
      }
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;

    if (materialRef.current) {
      materialRef.current.opacity = 0.4 + 0.2 * Math.sin(state.clock.elapsedTime * 2);
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={PARTICLE_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        size={0.05}
        color="#ff88ff"
        transparent
        opacity={0.5}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

// Wrapper: guard with feature flag OUTSIDE hooks
export default function HawkingOverlay() {
  const hawking = useUIStore(s => s.features?.hawking);
  if (!hawking) return null;
  return <HawkingParticles />;
}
