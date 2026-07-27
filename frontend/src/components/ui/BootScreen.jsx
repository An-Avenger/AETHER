// ═══════════════════════════════════════════════════════════════════
// AETHER — Cinematic Boot Sequence
// Deep space observatory initialization screen
// ═══════════════════════════════════════════════════════════════════

import React, { useEffect, useState, useRef, useCallback } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';

// Narrative poetic statements
const NARRATIVE_LINES = [
  'In the endless silence between galaxies...',
  'Gravity writes the history of the universe.',
  'Every photon carries the memory of distant stars.',
  'Beyond the edge of light...',
  '...a singularity awaits.',
  'Initializing AETHER Observatory...',
];

// Technical subsystem initialization steps
const TECH_STEPS = [
  'Loading Stellar Catalogue...',
  'Initializing Relativistic Physics...',
  'Calibrating Event Horizon Sensors...',
  'Synchronizing Deep Space Arrays...',
  'Initializing AI Scientist...',
  'Computing Space-Time Curvature...',
  'Preparing Observatory...',
  'System Online.',
];

export default function BootScreen() {
  const { dismissSplash } = useUIStore();
  const { setInitialized } = useSimulationStore();

  const [currentLineIndex, setCurrentLineIndex] = useState(-1);
  const [techStepIndex, setTechStepIndex] = useState(-1);
  const [techProgress, setTechProgress] = useState(0);
  const [isEnding, setIsEnding] = useState(false);
  const [isSkipped, setIsSkipped] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const droneGainRef = useRef(null);

  // ── Web Audio Synth Engine ────────────────────────────────────────
  const initAudio = useCallback(() => {
    if (audioCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      // Master gain
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.01, ctx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 3);
      masterGain.connect(ctx.destination);
      droneGainRef.current = masterGain;

      // 1. Deep Sub-Bass Drone (38 Hz)
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(38.89, ctx.currentTime); // C#1
      const subGain = ctx.createGain();
      subGain.gain.value = 0.5;
      subOsc.connect(subGain);
      subGain.connect(masterGain);
      subOsc.start();

      // 2. Ambient Mid Drone with lowpass filter
      const droneOsc = ctx.createOscillator();
      droneOsc.type = 'triangle';
      droneOsc.frequency.setValueAtTime(110.0, ctx.currentTime); // A2
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, ctx.currentTime);
      droneOsc.connect(filter);
      filter.connect(masterGain);
      droneOsc.start();

      // 3. Subtle Radio Static / Cosmic Noise
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 800;
      noiseFilter.Q.value = 3.0;
      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.02;
      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      whiteNoise.start();

      setAudioEnabled(true);
    } catch (e) {
      // Audio autoplay policy fallback
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (!audioCtxRef.current || !droneGainRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      droneGainRef.current.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      setTimeout(() => {
        ctx.close();
      }, 1300);
    } catch (e) {}
  }, []);

  // ── Skip Handler ──────────────────────────────────────────────────
  const triggerSkip = useCallback(() => {
    if (isEnding || isSkipped) return;
    setIsSkipped(true);
    setCurrentLineIndex(NARRATIVE_LINES.length - 1);
    setTechStepIndex(TECH_STEPS.length - 1);
    setTechProgress(100);
    
    // Smooth transition out
    setTimeout(() => {
      setIsEnding(true);
      stopAudio();
      setTimeout(() => {
        dismissSplash();
        setInitialized(true);
      }, 1600);
    }, 400);
  }, [isEnding, isSkipped, stopAudio, dismissSplash, setInitialized]);

  // Keyboard & Click Event Listeners for Skip
  useEffect(() => {
    const handleKeyDown = (e) => {
      initAudio();
      triggerSkip();
    };
    const handleClick = () => {
      initAudio();
      triggerSkip();
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('click', handleClick);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleClick);
    };
  }, [initAudio, triggerSkip]);

  // ── Canvas Starfield & Dust Engine ────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Create 300 procedural stars
    const stars = Array.from({ length: 350 }, () => ({
      x: (Math.random() - 0.5) * width * 2,
      y: (Math.random() - 0.5) * height * 2,
      z: Math.random() * 1000 + 1,
      size: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.8 + 0.2,
      birthTime: Math.random() * 5.0, // Staggered appearance
    }));

    // Create drifting cosmic dust
    const dustParticles = Array.from({ length: 60 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 120 + 40,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      alpha: Math.random() * 0.04 + 0.01,
    }));

    let startTime = performance.now();

    const render = (now) => {
      const elapsed = (now - startTime) / 1000;
      ctx.fillStyle = '#02040a';
      ctx.fillRect(0, 0, width, height);

      // Faint central nebula glow
      const cx = width / 2;
      const cy = height / 2;
      const nebulaGradient = ctx.createRadialGradient(
        cx, cy, 10,
        cx, cy, Math.min(width, height) * 0.6
      );
      const glowOpacity = Math.min(0.25, elapsed * 0.02);
      nebulaGradient.addColorStop(0, `rgba(0, 180, 216, ${glowOpacity})`);
      nebulaGradient.addColorStop(0.5, `rgba(74, 21, 75, ${glowOpacity * 0.5})`);
      nebulaGradient.addColorStop(1, 'rgba(2, 4, 10, 0)');
      ctx.fillStyle = nebulaGradient;
      ctx.fillRect(0, 0, width, height);

      // Render cosmic dust
      dustParticles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        const dGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
        dGrad.addColorStop(0, `rgba(0, 240, 255, ${p.alpha * Math.min(1, elapsed * 0.2)})`);
        dGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = dGrad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Render stars with slow camera zoom-in
      const cameraZ = elapsed * 15;
      stars.forEach((star) => {
        if (elapsed < star.birthTime) return; // Appear gradually

        let k = 400 / (star.z - cameraZ % 1000);
        let px = star.x * k + cx;
        let py = star.y * k + cy;

        if (px >= 0 && px < width && py >= 0 && py < height) {
          const size = Math.max(0.1, star.size * k * 0.5);
          const fadeIn = Math.min(1, (elapsed - star.birthTime) * 0.8);
          ctx.fillStyle = `rgba(224, 247, 255, ${star.alpha * fadeIn})`;
          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render(performance.now());

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // ── Main Timeline Animation Controller ────────────────────────────
  useEffect(() => {
    if (isSkipped) return;

    // Timeline configuration (in ms)
    const lineTimings = [800, 2400, 4200, 6000, 7800, 9400];

    const timeouts = [];

    lineTimings.forEach((time, index) => {
      timeouts.push(
        setTimeout(() => {
          setCurrentLineIndex(index);
          initAudio();
        }, time)
      );
    });

    // Start technical steps at 10.4 seconds
    timeouts.push(
      setTimeout(() => {
        let step = 0;
        const techInterval = setInterval(() => {
          setTechStepIndex(step);
          const prog = Math.round(((step + 1) / TECH_STEPS.length) * 100);
          setTechProgress(prog);

          step++;
          if (step >= TECH_STEPS.length) {
            clearInterval(techInterval);

            // Final completion -> Fade out boot screen
            setTimeout(() => {
              setIsEnding(true);
              stopAudio();
              setTimeout(() => {
                dismissSplash();
                setInitialized(true);
              }, 1600);
            }, 1000);
          }
        }, 380);
      }, 10400)
    );

    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [isSkipped, initAudio, stopAudio, dismissSplash, setInitialized]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#02040a',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#e0f7ff',
        fontFamily: 'var(--font-display, "Inter", sans-serif)',
        opacity: isEnding ? 0 : 1,
        transition: 'opacity 1.6s cubic-bezier(0.4, 0, 0.2, 1)',
        pointerEvents: isEnding ? 'none' : 'auto',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Background Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        }}
      />

      {/* Subtle Vignette Overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at center, transparent 40%, rgba(2,4,10,0.85) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Main Narrative Content Container */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          maxWidth: 800,
          padding: '0 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
        }}
      >
        {/* Poetic Narrative Lines */}
        <div style={{ minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {NARRATIVE_LINES.map((line, idx) => {
            const isActive = idx === currentLineIndex;
            const isPast = idx < currentLineIndex;

            if (!isActive && !isPast) return null;

            return (
              <div
                key={line}
                style={{
                  position: idx === currentLineIndex ? 'relative' : 'absolute',
                  fontSize: idx === 5 ? 'var(--text-xl, 22px)' : 'var(--text-lg, 18px)',
                  fontWeight: idx === 5 ? 700 : 300,
                  letterSpacing: idx === 5 ? '0.22em' : '0.14em',
                  color: idx === 5 ? '#00f0ff' : 'rgba(224, 247, 255, 0.9)',
                  textShadow: idx === 5 
                    ? '0 0 20px rgba(0,240,255,0.7), 0 0 40px rgba(0,180,216,0.3)'
                    : '0 0 12px rgba(0,180,216,0.3)',
                  opacity: isActive ? 1 : 0,
                  transform: isActive ? 'translateY(0px)' : 'translateY(-10px)',
                  transition: 'opacity 1.2s ease, transform 1.2s ease',
                  textTransform: idx === 5 ? 'uppercase' : 'none',
                }}
              >
                {line}
              </div>
            );
          })}
        </div>

        {/* Technical Progress Sequence */}
        {techStepIndex >= 0 && (
          <div
            style={{
              width: 380,
              marginTop: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              animation: 'fadeIn 0.8s ease',
            }}
          >
            {/* Active Subsystem Step Name */}
            <div
              style={{
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '11px',
                color: '#00f0ff',
                letterSpacing: '0.12em',
                textAlign: 'left',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>{TECH_STEPS[techStepIndex]}</span>
              <span>{techProgress}%</span>
            </div>

            {/* Custom Terminal Progress Bar */}
            <div
              style={{
                height: 4,
                width: '100%',
                background: 'rgba(0, 180, 216, 0.12)',
                borderRadius: 2,
                overflow: 'hidden',
                position: 'relative',
                border: '1px solid rgba(0, 240, 255, 0.2)',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${techProgress}%`,
                  background: 'linear-gradient(90deg, #0077b6, #00f0ff)',
                  boxShadow: '0 0 10px #00f0ff',
                  transition: 'width 0.3s ease-out',
                }}
              />
            </div>

            {/* Terminal Blocks */}
            <div
              style={{
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '9px',
                color: 'rgba(0, 240, 255, 0.4)',
                letterSpacing: '0.25em',
                textAlign: 'left',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
            >
              {'█'.repeat(Math.floor((techProgress / 100) * 32))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Hint */}
      <div
        style={{
          position: 'absolute',
          bottom: 32,
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '10px',
          color: 'rgba(224, 247, 255, 0.35)',
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          pointerEvents: 'none',
          animation: 'pulse 2s infinite ease-in-out',
        }}
      >
        Press any key or click to connect immediately
      </div>
    </div>
  );
}
