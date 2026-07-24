// ═══════════════════════════════════════════════════════════════════
// AETHER — Camera Rig Component  (FIXED)
// - Removed per-frame setParam calls (caused Zustand storms)
// - FOV sync via effect only when FOV changes
// - Distance/angle sync on mount only
// - Auto-rotation properly wired
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import useSimulationStore from '../../store/simulationStore';

export default function CameraRig() {
  const controlsRef = useRef(null);
  const { camera }  = useThree();
  const { params }  = useSimulationStore();

  // ── FOV sync ─────────────────────────────────────────────────────
  useEffect(() => {
    camera.fov = params.fieldOfView ?? 60;
    camera.updateProjectionMatrix();
  }, [params.fieldOfView, camera]);

  // ── Observer position sync ────────────────────────────────────────
  useEffect(() => {
    if (!controlsRef.current) return;
    const dist    = (params.observerDistance ?? 50) * 1.15;
    const inclRad = ((params.observerAngle ?? 75) * Math.PI) / 180;
    camera.position.set(
      dist * Math.sin(inclRad),
      dist * Math.cos(inclRad) * 0.5,
      dist * Math.cos(inclRad)
    );
    controlsRef.current.update();
  }, [params.observerDistance, params.observerAngle]);  // eslint-disable-line

  // ── Auto-rotate ───────────────────────────────────────────────────
  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    controlsRef.current.autoRotate      = params.cameraAutoRotate ?? false;
    controlsRef.current.autoRotateSpeed = (params.cameraAutoRotateSpeed ?? 0.3) * 2.0;
    controlsRef.current.update(delta);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={18}
      maxDistance={1000}
      rotateSpeed={0.45}
      zoomSpeed={0.8}
      makeDefault
    />
  );
}
