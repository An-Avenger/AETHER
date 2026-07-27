// ═══════════════════════════════════════════════════════════════════
// AETHER — Binary Black Hole Control Panel
// Floating UI for configuring binary parameters + live orbital data
// ═══════════════════════════════════════════════════════════════════

import React, { useMemo } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import { computeBinaryOrbital } from './binaryPhysics';

function formatTime(s) {
  if (!isFinite(s)) return '∞';
  if (s < 1) return `${(s * 1000).toFixed(1)} ms`;
  if (s < 60) return `${s.toFixed(2)} s`;
  if (s < 3600) return `${(s / 60).toFixed(1)} min`;
  if (s < 86400 * 365) return `${(s / 3600).toFixed(1)} hr`;
  return `${(s / (86400 * 365)).toExponential(2)} yr`;
}

function formatFreq(f) {
  if (f < 1) return `${(f * 1000).toFixed(2)} mHz`;
  if (f < 1000) return `${f.toFixed(2)} Hz`;
  return `${(f / 1000).toFixed(2)} kHz`;
}

export default function BinaryControlPanel() {
  const { panels, closePanel } = useUIStore();
  const { params, setParam } = useSimulationStore();

  const m1 = params.mass;
  const m2 = params._binaryM2 || params.mass * 0.8;
  const sep = params._binarySeparation || 12;

  const orbital = useMemo(() => computeBinaryOrbital(m1, m2, sep), [m1, m2, sep]);

  if (!panels.binary) return null;

  const sliderStyle = {
    width: '100%',
    accentColor: '#b44dff',
    background: 'transparent',
    cursor: 'pointer',
  };

  const metricStyle = {
    padding: 'var(--space-2) var(--space-3)',
    textAlign: 'center',
    borderRight: '1px solid var(--glass-border)',
  };

  return (
    <div
      id="binary-control-panel"
      style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 190,
        width: 520,
        background: 'rgba(3, 3, 18, 0.97)',
        border: '1px solid rgba(180, 77, 255, 0.3)',
        borderRadius: 'var(--radius-lg)',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 0 50px rgba(180, 77, 255, 0.1)',
        overflow: 'hidden',
      }}
      role="dialog"
      aria-label="Binary Black Hole Controls"
    >
      {/* Header */}
      <div style={{
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(180, 77, 255, 0.04)',
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xs)', fontWeight: 700, letterSpacing: '0.14em', color: '#b44dff' }}>
          ⚛ BINARY BLACK HOLE MODE
        </div>
        <button className="btn btn-ghost btn-icon" onClick={() => closePanel('binary')} aria-label="Close">✕</button>
      </div>

      {/* Controls */}
      <div style={{ padding: 'var(--space-3) var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {/* Mass 2 slider */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', letterSpacing: '0.1em' }}>COMPANION MASS</span>
            <span style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: '#b44dff' }}>{m2.toFixed(1)} M☉</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={100}
            step={0.5}
            value={m2}
            onChange={e => setParam('_binaryM2', parseFloat(e.target.value))}
            style={sliderStyle}
          />
        </div>

        {/* Separation slider */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', letterSpacing: '0.1em' }}>SEPARATION</span>
            <span style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: '#b44dff' }}>{sep.toFixed(1)} rₛ</span>
          </div>
          <input
            type="range"
            min={3}
            max={50}
            step={0.5}
            value={sep}
            onChange={e => setParam('_binarySeparation', parseFloat(e.target.value))}
            style={sliderStyle}
          />
        </div>
      </div>

      {/* Orbital Metrics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr 1fr',
        borderTop: '1px solid var(--glass-border)',
      }}>
        {[
          { label: 'Orbital Period', value: formatTime(orbital.orbitalPeriod) },
          { label: 'GW Frequency', value: formatFreq(orbital.fGW) },
          { label: 'v_orb / c', value: orbital.vOrbFracC.toFixed(4) },
          { label: 'Time to Merge', value: formatTime(orbital.tau) },
        ].map(({ label, value }) => (
          <div key={label} style={metricStyle}>
            <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginBottom: 3 }}>{label}</div>
            <div style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: '#b44dff', fontWeight: 600 }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Status bar */}
      <div style={{
        padding: 'var(--space-2) var(--space-4)',
        fontSize: '9px',
        color: orbital.isMerging ? 'var(--color-warning)' : 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        background: 'rgba(0,0,0,0.3)',
        textAlign: 'center',
        borderTop: '1px solid var(--glass-border)',
      }}>
        {orbital.isMerging
          ? '⚠ MERGER REGIME — separation ≤ rISCO (GR corrections needed)'
          : `Mass ratio q = ${orbital.massRatio.toFixed(2)} · η = ${orbital.eta.toFixed(4)} · Mc = ${orbital.chirpMassSolar.toFixed(2)} M☉`
        }
      </div>
    </div>
  );
}
