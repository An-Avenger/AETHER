// ═══════════════════════════════════════════════════════════════════
// AETHER — Splash / Loading Screen
// ═══════════════════════════════════════════════════════════════════

import React, { useEffect, useState } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';

const LOAD_STEPS = [
  'Initializing physics engine...',
  'Loading spacetime metric tensors...',
  'Calibrating geodesic solver...',
  'Preparing shader pipeline...',
  'Generating star catalog...',
  'Connecting AI module...',
  'Warming up neural surrogate...',
  'AETHER ready.',
];

export default function SplashScreen() {
  const { showSplash, dismissSplash } = useUIStore();
  const { setInitialized, setLoadProgress } = useSimulationStore();
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!showSplash) return;

    let stepIdx = 0;
    const interval = setInterval(() => {
      stepIdx++;
      const prog = Math.round((stepIdx / LOAD_STEPS.length) * 100);
      setStep(stepIdx - 1);
      setProgress(prog);
      setLoadProgress(prog);

      if (stepIdx >= LOAD_STEPS.length) {
        clearInterval(interval);
        setTimeout(() => {
          setVisible(false);
          setTimeout(() => {
            dismissSplash();
            setInitialized(true);
          }, 600);
        }, 600);
      }
    }, 320);

    return () => clearInterval(interval);
  }, [showSplash]);

  if (!showSplash) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'var(--color-void)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 'var(--space-8)',
      zIndex: 9999,
      opacity: visible ? 1 : 0,
      transition: 'opacity 0.6s ease',
    }}>
      {/* Background pattern */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `
          radial-gradient(circle at 20% 30%, rgba(0,60,120,0.12) 0%, transparent 50%),
          radial-gradient(circle at 80% 70%, rgba(80,0,120,0.08) 0%, transparent 50%),
          radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 100%)
        `,
        pointerEvents: 'none',
      }} />

      {/* Logo */}
      <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
        {/* Spinner rings */}
        <div style={{ position: 'relative', width: 100, height: 100, margin: '0 auto var(--space-6)' }}>
          <div style={{
            position: 'absolute', inset: 0,
            border: '2px solid transparent',
            borderTopColor: 'var(--color-primary-400)',
            borderRightColor: 'rgba(0,180,216,0.2)',
            borderRadius: '50%',
            animation: 'spin 1.2s linear infinite',
          }} />
          <div style={{
            position: 'absolute', inset: 14,
            border: '2px solid transparent',
            borderBottomColor: 'var(--color-purple-300)',
            borderLeftColor: 'rgba(180,77,255,0.2)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite reverse',
          }} />
          <div style={{
            position: 'absolute', inset: 28,
            border: '1px solid transparent',
            borderTopColor: 'var(--color-gold-400)',
            borderRadius: '50%',
            animation: 'spin 2s linear infinite',
          }} />
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28,
            color: 'var(--color-primary-300)',
          }}>
            ◉
          </div>
        </div>

        {/* Title */}
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-4xl)',
          fontWeight: 900,
          letterSpacing: '0.30em',
          color: 'var(--text-primary)',
          textShadow: '0 0 30px rgba(0,180,216,0.6), 0 0 80px rgba(0,180,216,0.2)',
          marginBottom: 'var(--space-2)',
        }}>
          AETHER
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-sm)',
          color: 'var(--text-muted)',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
        }}>
          AI-Enhanced Event Horizon Exploration
        </div>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-xs)',
          color: 'rgba(0,180,216,0.4)',
          letterSpacing: '0.08em',
          marginTop: 4,
        }}>
          Relativistic Simulation Platform v1.0
        </div>
      </div>

      {/* Progress */}
      <div style={{ width: 380, position: 'relative', zIndex: 1 }}>
        {/* Status text */}
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-sm)',
          color: 'var(--color-primary-300)',
          marginBottom: 'var(--space-3)',
          textAlign: 'center',
          minHeight: 20,
          animation: 'data-flicker 0.1s ease',
        }}>
          {LOAD_STEPS[Math.min(step, LOAD_STEPS.length - 1)]}
        </div>

        {/* Progress bar */}
        <div style={{
          height: 3,
          background: 'rgba(0,180,216,0.10)',
          borderRadius: 2,
          overflow: 'hidden',
          border: '1px solid rgba(0,180,216,0.15)',
        }}>
          <div style={{
            height: '100%',
            width: `${progress}%`,
            background: 'linear-gradient(90deg, var(--color-primary-700), var(--color-primary-400))',
            borderRadius: 2,
            transition: 'width 0.3s ease-out',
            boxShadow: '0 0 10px rgba(0,180,216,0.5)',
          }} />
        </div>

        {/* Percentage */}
        <div style={{
          marginTop: 'var(--space-2)',
          textAlign: 'right',
          fontFamily: 'var(--font-display)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-muted)',
          letterSpacing: '0.12em',
        }}>
          {progress}%
        </div>
      </div>

      {/* Footer tags */}
      <div style={{
        position: 'absolute',
        bottom: 'var(--space-6)',
        display: 'flex',
        gap: 'var(--space-4)',
        flexWrap: 'wrap',
        justifyContent: 'center',
      }}>
        {['General Relativity', 'WebGL 2.0', 'PyTorch Neural Surrogate', 'Gemini AI'].map((tag) => (
          <span key={tag} style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-muted)',
            padding: '3px 8px',
            border: '1px solid rgba(0,180,216,0.12)',
            borderRadius: 'var(--radius-sm)',
          }}>
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
