// ═══════════════════════════════════════════════════════════════════
// AETHER — Binary Black Hole R3F Scene Component
// Renders two orbiting black holes with gravitational wave trails
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';
import { binaryPositions, computeBinaryOrbital } from './binaryPhysics';

function BinaryBlackHoleInner() {
  const features = useUIStore(s => s.features);
  const params   = useSimulationStore(s => s.params);

  const group1Ref = useRef();
  const group2Ref = useRef();
  const trailRef  = useRef();
  const phaseRef  = useRef(0);

  // Binary config from simulation store
  const m1 = params.mass;
  const m2 = params._binaryM2 || params.mass * 0.8;
  const sep = params._binarySeparation || 12;

  const orbital = useMemo(() => computeBinaryOrbital(m1, m2, sep), [m1, m2, sep]);

  // Trail geometry
  const trailCount = 120;
  const trailPositions = useMemo(() => new Float32Array(trailCount * 2 * 3), [trailCount]);
  const trailColors    = useMemo(() => {
    const arr = new Float32Array(trailCount * 2 * 4);
    for (let i = 0; i < trailCount; i++) {
      const t = i / trailCount;
      // BH1 trail — cyan
      arr[i * 8 + 0] = 0; arr[i * 8 + 1] = 0.7 * t; arr[i * 8 + 2] = 0.85 * t; arr[i * 8 + 3] = t * 0.6;
      // BH2 trail — purple
      arr[i * 8 + 4] = 0.7 * t; arr[i * 8 + 5] = 0.3 * t; arr[i * 8 + 6] = 1.0 * t; arr[i * 8 + 7] = t * 0.5;
    }
    return arr;
  }, [trailCount]);

  // BH sphere material
  const bhMat1 = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.0, 0.0, 0.0) }), []);
  const bhMat2 = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.0, 0.04) }), []);

  // Glow materials
  const glowMat1 = useMemo(() => new THREE.MeshBasicMaterial({
    color: new THREE.Color(0, 0.7, 0.85),
    transparent: true,
    opacity: 0.15,
    side: THREE.BackSide,
  }), []);
  const glowMat2 = useMemo(() => new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.7, 0.3, 1.0),
    transparent: true,
    opacity: 0.12,
    side: THREE.BackSide,
  }), []);

  const bhSphere = useMemo(() => new THREE.SphereGeometry(1, 24, 24), []);
  const glowSphere = useMemo(() => new THREE.SphereGeometry(1.4, 16, 16), []);

  // Scale factor: BH sizes relative to mass
  const scale1 = Math.pow(m1, 0.33) * 0.3;
  const scale2 = Math.pow(m2, 0.33) * 0.3;
  const displaySep = sep * 0.4; // visual separation

  // Track trail history
  const trailHistRef = useRef([]);

  useFrame((_, delta) => {
    if (!features.binary || params.isPaused) return;

    const speed = orbital.orbitalFreq * Math.PI * 2 * params.simulationSpeed;
    phaseRef.current += speed * delta;

    const pos = binaryPositions(phaseRef.current, m1, m2, displaySep);

    if (group1Ref.current) {
      group1Ref.current.position.set(pos.x1, 0, pos.z1);
    }
    if (group2Ref.current) {
      group2Ref.current.position.set(pos.x2, 0, pos.z2);
    }

    // Update trail
    const hist = trailHistRef.current;
    hist.push({ ...pos });
    if (hist.length > trailCount) hist.shift();

    if (trailRef.current) {
      const geo = trailRef.current.geometry;
      const posAttr = geo.getAttribute('position');
      for (let i = 0; i < hist.length; i++) {
        const h = hist[i];
        posAttr.setXYZ(i * 2,     h.x1, 0, h.z1);
        posAttr.setXYZ(i * 2 + 1, h.x2, 0, h.z2);
      }
      posAttr.needsUpdate = true;
    }
  });

  if (!features.binary) return null;

  return (
    <group>
      {/* BH 1 */}
      <group ref={group1Ref}>
        <mesh geometry={bhSphere} material={bhMat1} scale={scale1} />
        <mesh geometry={glowSphere} material={glowMat1} scale={scale1} />
      </group>

      {/* BH 2 */}
      <group ref={group2Ref}>
        <mesh geometry={bhSphere} material={bhMat2} scale={scale2} />
        <mesh geometry={glowSphere} material={glowMat2} scale={scale2} />
      </group>

      {/* Orbital trails */}
      <points ref={trailRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={trailCount * 2}
            array={trailPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={trailCount * 2}
            array={trailColors}
            itemSize={4}
          />
        </bufferGeometry>
        <pointsMaterial
          vertexColors
          transparent
          size={0.15}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

// Wrapper to avoid conditional hooks — always mount, conditionally render internals
export default function BinaryBlackHole() {
  const binary = useUIStore(s => s.features.binary);
  if (!binary) return null;
  return <BinaryBlackHoleInner />;
}
