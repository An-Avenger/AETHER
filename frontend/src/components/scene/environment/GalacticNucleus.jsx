// ═══════════════════════════════════════════════════════════════════
// AETHER — Galactic Nucleus
// Physically-inspired environment representing a supermassive black
// hole embedded within a dense nuclear star cluster, complete with
// gas filaments, dust lanes, and a glowing galactic bulge.
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import useSimulationStore from '../../../store/simulationStore';

// ── Shared Shader Chunks ──────────────────────────────────────────

const LENSING_CHUNK = /* glsl */`
  uniform float uLensingStrength;
  uniform float uBHRadius;
  uniform vec3  uBHPosition;

  vec3 applyLensing(vec3 pos) {
    vec3 toBH = uBHPosition - pos;
    float dist = length(toBH);
    float lensR = uBHRadius * 4.0;
    
    if (dist < lensR && dist > 0.01 && uLensingStrength > 0.0) {
      float d = uLensingStrength * (lensR * lensR) / (dist * dist) * 0.5;
      pos -= normalize(toBH) * d;
    }
    return pos;
  }
`;

// ── Nuclear Star Cluster ──────────────────────────────────────────

const STARS_VERT = /* glsl */`
  attribute float aSize;
  attribute vec3  aColor;
  
  // Orbital parameters
  attribute float aSemiMajor;
  attribute float aEccentricity;
  attribute float aInclination;
  attribute float aAscendingNode;
  attribute float aPhase;
  attribute float aSpeed;

  varying vec3  vColor;
  varying float vAlpha;

  uniform float uTime;
  ${LENSING_CHUNK}

  // Rotation matrix around Y axis (longitude of ascending node)
  mat3 rotY(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat3(
      c, 0.0, s,
      0.0, 1.0, 0.0,
      -s, 0.0, c
    );
  }

  // Rotation matrix around X axis (inclination)
  mat3 rotX(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat3(
      1.0, 0.0, 0.0,
      0.0, c, -s,
      0.0, s, c
    );
  }

  void main() {
    vColor = aColor;
    vAlpha = 1.0;

    // 1. Orbital Mechanics (Approximate Keplerian)
    float M = aPhase + aSpeed * uTime * 0.1; 
    // First-order approximation of Eccentric Anomaly
    float E = M + aEccentricity * sin(M) * (1.0 + aEccentricity * cos(M));
    
    float x = aSemiMajor * (cos(E) - aEccentricity);
    float z = aSemiMajor * sqrt(1.0 - aEccentricity * aEccentricity) * sin(E);
    
    vec3 localPos = vec3(x, 0.0, z);

    // 2. Apply 3D rotations for orbital plane
    mat3 planeRot = rotY(aAscendingNode) * rotX(aInclination);
    vec3 pos = planeRot * localPos;

    // 3. Gravitational Lensing
    pos = applyLensing(pos);

    // 4. Hide if inside event horizon
    float distToBH = length(uBHPosition - pos);
    if (distToBH < uBHRadius * 0.95) {
      gl_PointSize = 0.0;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      return;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (400.0 / -mvPos.z);
    
    // Scale down size if very far to prevent pixelation noise
    if (-mvPos.z > 3000.0) gl_PointSize *= 0.5;
    
    // Global clamp to prevent overdraw blowout
    gl_PointSize = clamp(gl_PointSize, 0.0, 15.0);

    gl_Position = projectionMatrix * mvPos;
  }
`;

const STARS_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    // Dimmer core, no blown-out edges
    float intensity = exp(-r * 4.0);
    gl_FragColor = vec4(vColor * 0.8, intensity * vAlpha * 0.6);
  }
`;

// ── Gas Filaments / Accretion Inflow ──────────────────────────────

const GAS_VERT = /* glsl */`
  attribute float aSize;
  attribute float aAlpha;
  attribute vec3  aColor;
  
  varying vec3  vColor;
  varying float vAlpha;

  uniform float uTime;
  ${LENSING_CHUNK}

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;

    vec3 pos = position;
    
    // Slowly rotate the entire gas structure
    float angle = uTime * 0.02;
    float s = sin(angle);
    float c = cos(angle);
    pos = vec3(
      pos.x * c - pos.z * s,
      pos.y,
      pos.x * s + pos.z * c
    );

    pos = applyLensing(pos);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * (600.0 / -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GAS_FRAG = /* glsl */`
  varying vec3  vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;

    float intensity = exp(-r * 3.0);
    gl_FragColor = vec4(vColor * 0.7, intensity * vAlpha * 0.5);
  }
`;

// ── Galactic Bulge (Background Sphere) ────────────────────────────

const BULGE_VERT = /* glsl */`
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BULGE_FRAG = /* glsl */`
  varying vec3 vPos;
  void main() {
    vec3 dir = normalize(vPos);
    
    // Elliptical gradient representing the galactic core
    // Compress Y axis to make it look like an edge-on/tilted bulge
    float y = dir.y * 2.5; 
    float x = dir.x;
    float z = dir.z;
    float r = sqrt(x*x + y*y + z*z);
    
    // Intensity falls off exponentially
    float intensity = exp(-r * 3.5);
    
    // Add a secondary wider, dimmer halo
    float halo = exp(-r * 1.2) * 0.3;
    
    // Galactic core colors (golden white/yellowish)
    vec3 coreColor = vec3(1.0, 0.9, 0.7);
    vec3 haloColor = vec3(0.6, 0.4, 0.2);
    
    vec3 finalColor = coreColor * intensity + haloColor * halo;
    
    // Dim it down significantly so it stays in the background
    gl_FragColor = vec4(finalColor * 0.04, 1.0);
  }
`;

// ── Distant Globular Clusters ─────────────────────────────────────

const GLOBULAR_VERT = /* glsl */`
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 4000.0 / -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GLOBULAR_FRAG = /* glsl */`
  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float r = dot(uv, uv);
    if (r > 1.0) discard;
    float intensity = exp(-r * 2.5);
    gl_FragColor = vec4(1.0, 0.85, 0.65, intensity * 0.5);
  }
`;

export default function GalacticNucleus() {
  const starsMatRef = useRef(null);
  const gasMatRef = useRef(null);
  
  const backgroundQuality = useSimulationStore(state => state.params.backgroundQuality);
  const lensingStrength = useSimulationStore(state => state.params.lensingStrength ?? 1.0);

  // 1. Generate Nuclear Star Cluster
  const starGeo = useMemo(() => {
    const qMult = backgroundQuality === 'ultra' ? 1.0 : backgroundQuality === 'high' ? 0.7 : backgroundQuality === 'medium' ? 0.4 : 0.2;
    const count = Math.floor(15000 * qMult);
    
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const a = new Float32Array(count);
    const e = new Float32Array(count);
    const i = new Float32Array(count);
    const node = new Float32Array(count);
    const phase = new Float32Array(count);
    const speed = new Float32Array(count);

    for (let j = 0; j < count; j++) {
      // Density increases dramatically near the center (Plummer-like distribution for semi-major axis)
      // We use a power-law to cluster heavily at small radii
      const radiusRand = Math.pow(Math.random(), 3.0); 
      const semiMajor = 15.0 + radiusRand * 2500.0;
      
      a[j] = semiMajor;
      
      // Different orbital families based on regions
      let ecc = Math.random() * 0.3; // default mostly circular
      let inc = (Math.random() - 0.5) * Math.PI; // default spherical distribution
      
      const family = Math.random();
      if (family < 0.2) {
        // Disk family: low inclination, low eccentricity
        inc = (Math.random() - 0.5) * 0.2;
        ecc = Math.random() * 0.1;
      } else if (family < 0.35) {
        // Highly eccentric family (radial plunging orbits)
        ecc = 0.7 + Math.random() * 0.28;
      }
      
      e[j] = ecc;
      i[j] = inc;
      node[j] = Math.random() * Math.PI * 2;
      phase[j] = Math.random() * Math.PI * 2;
      
      // Kepler's third law: v ~ 1/sqrt(r), angular speed ~ 1/r^1.5
      // Boost speed overall for visual dramatic effect
      speed[j] = (300.0 / Math.pow(semiMajor, 1.5)) * (0.8 + Math.random() * 0.4);

      // Stellar populations
      let r=1, g=1, b=1, size=1.0;
      const pop = Math.random();
      if (pop < 0.05) {
        // Blue Giants
        r = 0.5; g = 0.8; b = 1.0;
        size = 2.5 + Math.random() * 2.0;
      } else if (pop < 0.15) {
        // Red Giants / Cool stars
        r = 1.0; g = 0.5; b = 0.2;
        size = 2.0 + Math.random() * 1.5;
      } else if (pop < 0.5) {
        // Sun-like yellow
        r = 1.0; g = 0.9; b = 0.7;
        size = 1.0 + Math.random() * 1.0;
      } else {
        // Red dwarfs (dimmer, smaller)
        r = 1.0; g = 0.7; b = 0.5;
        size = 0.5 + Math.random() * 0.8;
      }
      
      colors[j*3] = r;
      colors[j*3+1] = g;
      colors[j*3+2] = b;
      sizes[j] = size;
    }

    const geo = new THREE.BufferGeometry();
    // Dummy position attribute, we compute real pos in shader
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSemiMajor', new THREE.BufferAttribute(a, 1));
    geo.setAttribute('aEccentricity', new THREE.BufferAttribute(e, 1));
    geo.setAttribute('aInclination', new THREE.BufferAttribute(i, 1));
    geo.setAttribute('aAscendingNode', new THREE.BufferAttribute(node, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    return geo;
  }, [backgroundQuality]);

  // 2. Generate Volumetric Gas Filaments and Molecular Clouds
  const gasGeo = useMemo(() => {
    const count = 4000;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let j = 0; j < count; j++) {
      const type = Math.random();
      
      if (type < 0.6) {
        // Spiral inflow filaments (Hot gas, bright orange/blue)
        const angle = Math.random() * Math.PI * 2;
        const radius = 20.0 + Math.pow(Math.random(), 2.0) * 800.0;
        
        // Add spiral winding
        const spiralAngle = angle + (1000.0 / radius);
        
        // Add noise/thickness
        const thickness = radius * 0.1;
        const x = Math.cos(spiralAngle) * radius + (Math.random()-0.5)*thickness;
        const z = Math.sin(spiralAngle) * radius + (Math.random()-0.5)*thickness;
        const y = (Math.random() - 0.5) * (radius * 0.15); // Flatter disk
        
        pos[j*3] = x; pos[j*3+1] = y; pos[j*3+2] = z;
        sizes[j] = 4.0 + Math.random() * 8.0; // Much smaller
        alphas[j] = 0.02 + Math.random() * 0.05;
        
        if (Math.random() > 0.5) {
          colors[j*3] = 0.8; colors[j*3+1] = 0.3; colors[j*3+2] = 0.1; // Orange gas
        } else {
          colors[j*3] = 0.1; colors[j*3+1] = 0.4; colors[j*3+2] = 0.8; // Cyan gas
        }
      } else {
        // Molecular dust clouds (Dark, large, obscuring)
        const radius = 100.0 + Math.random() * 1500.0;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2.0 * Math.random() - 1.0);
        
        pos[j*3] = radius * Math.sin(phi) * Math.cos(theta);
        pos[j*3+1] = radius * Math.sin(phi) * Math.sin(theta) * 0.3; // squashed
        pos[j*3+2] = radius * Math.cos(phi);
        
        sizes[j] = 40.0 + Math.random() * 80.0; // Reduced from 300 to avoid covering screen
        alphas[j] = 0.01 + Math.random() * 0.02;
        
        // Dark brown / deep red
        colors[j*3] = 0.05; colors[j*3+1] = 0.02; colors[j*3+2] = 0.01;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uLensingStrength: { value: lensingStrength },
    uBHRadius: { value: 14 },
    uBHPosition: { value: new THREE.Vector3(0, 0, 0) },
  }), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (starsMatRef.current) {
      starsMatRef.current.uniforms.uTime.value = t;
      starsMatRef.current.uniforms.uLensingStrength.value = lensingStrength;
    }
    if (gasMatRef.current) {
      gasMatRef.current.uniforms.uTime.value = t;
      gasMatRef.current.uniforms.uLensingStrength.value = lensingStrength;
    }
  });

  return (
    <group name="galactic-nucleus">
      {/* 1. Nuclear Star Cluster */}
      <points geometry={starGeo} frustumCulled={false}>
        <shaderMaterial
          ref={starsMatRef}
          vertexShader={STARS_VERT}
          fragmentShader={STARS_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 2. Gas Filaments and Molecular Clouds */}
      <points geometry={gasGeo} frustumCulled={false}>
        <shaderMaterial
          ref={gasMatRef}
          vertexShader={GAS_VERT}
          fragmentShader={GAS_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* 3. Distant Galactic Bulge */}
      <mesh scale={[3500, 3500, 3500]}>
        <sphereGeometry args={[1, 32, 32]} />
        <shaderMaterial
          vertexShader={BULGE_VERT}
          fragmentShader={BULGE_FRAG}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      
      {/* Distant Globular Clusters (Static dots on the background) */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute 
            attach="attributes-position" 
            count={20} 
            array={new Float32Array([...Array(60)].map(() => (Math.random() - 0.5) * 6000))} 
            itemSize={3} 
          />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={GLOBULAR_VERT}
          fragmentShader={GLOBULAR_FRAG}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
