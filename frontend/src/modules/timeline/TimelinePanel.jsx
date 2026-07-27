// ═══════════════════════════════════════════════════════════════════
// AETHER — Scientific Timeline Panel
// Shows three synchronized clocks: Earth, Observer, Photon
// ═══════════════════════════════════════════════════════════════════

import React, { useEffect, useRef } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import { computeTimelineRates, formatRate } from './timelinePhysics';

function AnimatedClock({ rate, label, color, elapsed }) {
  const displayTime = elapsed * rate;
  const h = Math.floor(displayTime / 3600);
  const m = Math.floor((displayTime % 3600) / 60);
  const s = displayTime % 60;

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 4,
      padding: 'var(--space-3)',
      background: 'rgba(0,0,0,0.3)',
      border: `1px solid ${color}40`,
      borderRadius: 'var(--radius-md)',
    }}>
      <div style={{ fontSize: '10px', color, fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {label}
      </div>
      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: 'var(--text-lg)',
        color,
        letterSpacing: '0.08em',
        textShadow: `0 0 10px ${color}80`,
      }}>
        {String(h).padStart(2,'0')}:{String(m).padStart(2,'0')}:{s.toFixed(1).padStart(4,'0')}
      </div>
      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textAlign: 'center' }}>
        {formatRate(rate)}
      </div>
    </div>
  );
}

export default function TimelinePanel() {
  const { panels, closePanel } = useUIStore();
  const physics = useSimulationStore(s => s.physics);
  const runtime = useSimulationStore(s => s.runtime);

  if (!panels.timeline) return null;

  const { earthRate, observerRate, photonPhase, ratio } = computeTimelineRates(physics);
  const elapsed = runtime.simulationTime;

  return (
    <div
      id="timeline-panel"
      style={{
        position: 'fixed',
        bottom: 60,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 180,
        width: 520,
        background: 'rgba(3, 3, 18, 0.96)',
        border: '1px solid rgba(0, 180, 216, 0.35)',
        borderRadius: 'var(--radius-lg)',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 0 40px rgba(0, 180, 216, 0.12)',
        overflow: 'hidden',
      }}
      role="dialog"
      aria-label="Scientific Timeline"
    >
      {/* Header */}
      <div style={{
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(0, 180, 216, 0.05)',
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xs)', fontWeight: 700, letterSpacing: '0.14em', color: 'var(--text-accent)' }}>
          ⏱ RELATIVISTIC TIME COMPARISON
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            1 obs sec = {ratio} Earth sec
          </span>
          <button className="btn btn-ghost btn-icon" onClick={() => closePanel('timeline')} aria-label="Close">✕</button>
        </div>
      </div>

      {/* Clocks */}
      <div style={{ padding: 'var(--space-3)', display: 'flex', gap: 'var(--space-2)' }}>
        <AnimatedClock rate={earthRate}    label="Earth"    color="#00b4d8" elapsed={elapsed} />
        <AnimatedClock rate={observerRate} label="Observer" color="#b44dff" elapsed={elapsed} />
        <AnimatedClock rate={photonPhase}  label="Photon"   color="#ffd60a" elapsed={elapsed} />
      </div>

      <div style={{
        padding: 'var(--space-2) var(--space-4)',
        fontSize: '10px',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        borderTop: '1px solid var(--glass-border)',
        textAlign: 'center',
      }}>
        Schwarzschild proper time: τ = t√(1 − rₛ/r) &nbsp;|&nbsp; Photon: no proper time (shows phase)
      </div>
    </div>
  );
}
