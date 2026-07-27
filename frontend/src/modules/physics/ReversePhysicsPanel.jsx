// ═══════════════════════════════════════════════════════════════════
// AETHER — Reverse Physics Panel
// Lets the user specify desired observables and computes required params.
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useCallback } from 'react';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';
import { solveReversePhysics } from './reversePhysics';

const FIELDS = [
  {
    key: 'timeDilation',
    label: 'Time Dilation Factor',
    unit: '(0–1)',
    placeholder: 'e.g. 0.75',
    hint: 'τ/t = √(1 − rₛ/r)',
    min: 0.001,
    max: 0.9999,
  },
  {
    key: 'redshiftZ',
    label: 'Gravitational Redshift z',
    unit: '',
    placeholder: 'e.g. 0.5',
    hint: 'z = 1/√(1 − rₛ/r) − 1',
    min: 0.001,
    max: 1e6,
  },
  {
    key: 'escapeVelocityC',
    label: 'Escape Velocity (fraction c)',
    unit: '(0–1)',
    placeholder: 'e.g. 0.5',
    hint: 'v_esc = √(rₛ/r)',
    min: 0.001,
    max: 0.9999,
  },
  {
    key: 'schwarzschildRadiusKm',
    label: 'Schwarzschild Radius',
    unit: 'km',
    placeholder: 'e.g. 29.5',
    hint: 'rₛ = 2GM/c²',
    min: 0.001,
    max: 1e12,
  },
];

export default function ReversePhysicsPanel() {
  const { panels, closePanel, notify } = useUIStore();
  const { setParams } = useSimulationStore();
  const [values, setValues] = useState({});
  const [result, setResult] = useState(null);

  if (!panels.reversePhysics) return null;

  const handleChange = (key, raw) => {
    setValues(v => ({ ...v, [key]: raw }));
    setResult(null);
  };

  const handleSolve = useCallback(() => {
    const targets = {};
    for (const field of FIELDS) {
      const raw = values[field.key];
      if (raw !== undefined && raw !== '') {
        const n = parseFloat(raw);
        if (!isNaN(n)) targets[field.key] = n;
      }
    }
    if (Object.keys(targets).length === 0) {
      notify('warning', 'Enter at least one target value to solve.');
      return;
    }
    const { params, warnings } = solveReversePhysics(targets, {});
    setResult({ params, warnings });
  }, [values, notify]);

  const handleApply = useCallback(() => {
    if (!result?.params || Object.keys(result.params).length === 0) return;
    setParams(result.params);
    notify('success', 'Reverse physics applied to simulation.');
  }, [result, setParams, notify]);

  return (
    <div
      id="reverse-physics-panel"
      style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 200,
        width: 380,
        background: 'rgba(3, 3, 18, 0.97)',
        border: '1px solid rgba(0, 180, 216, 0.4)',
        borderRadius: 'var(--radius-lg)',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 0 60px rgba(0, 180, 216, 0.18), 0 0 120px rgba(180, 77, 255, 0.08)',
        overflow: 'hidden',
      }}
      role="dialog"
      aria-label="Reverse Physics Engine"
    >
      {/* Header */}
      <div style={{
        padding: 'var(--space-4) var(--space-5)',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(0, 180, 216, 0.06)',
      }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-sm)', fontWeight: 700, letterSpacing: '0.12em', color: 'var(--text-accent)' }}>
            ⚙ REVERSE PHYSICS ENGINE
          </div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: 2 }}>
            Enter desired observables → compute required parameters
          </div>
        </div>
        <button className="btn btn-ghost btn-icon" onClick={() => closePanel('reversePhysics')} aria-label="Close">✕</button>
      </div>

      {/* Fields */}
      <div style={{ padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {FIELDS.map(field => (
          <div key={field.key}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <label style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', fontWeight: 500 }}>
                {field.label}
              </label>
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {field.unit}
              </span>
            </div>
            <input
              type="number"
              id={`reverse-${field.key}`}
              placeholder={field.placeholder}
              value={values[field.key] ?? ''}
              onChange={e => handleChange(field.key, e.target.value)}
              min={field.min}
              max={field.max}
              style={{
                width: '100%',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 'var(--radius-sm)',
                padding: 'var(--space-2) var(--space-3)',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-sm)',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
              {field.hint}
            </div>
          </div>
        ))}

        <button
          id="btn-reverse-solve"
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
          onClick={handleSolve}
        >
          ⚡ Solve
        </button>

        {/* Result */}
        {result && (
          <div style={{
            background: 'rgba(0, 180, 216, 0.06)',
            border: '1px solid rgba(0, 180, 216, 0.2)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-3)',
          }}>
            {result.warnings.length > 0 && (
              <div style={{ marginBottom: 'var(--space-2)' }}>
                {result.warnings.map((w, i) => (
                  <div key={i} style={{ fontSize: '11px', color: '#ffb347', marginBottom: 2 }}>⚠ {w}</div>
                ))}
              </div>
            )}
            {Object.keys(result.params).length > 0 ? (
              <>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>
                  Computed parameters:
                </div>
                {result.params.mass !== undefined && (
                  <div className="status-ribbon-item" style={{ marginBottom: 4 }}>
                    <span>Mass</span>
                    <span className="status-ribbon-value">{result.params.mass.toFixed(2)} M☉</span>
                  </div>
                )}
                {result.params.observerDistance !== undefined && (
                  <div className="status-ribbon-item" style={{ marginBottom: 4 }}>
                    <span>Observer Distance</span>
                    <span className="status-ribbon-value">{result.params.observerDistance.toFixed(2)} rₛ</span>
                  </div>
                )}
                <button
                  id="btn-reverse-apply"
                  className="btn btn-ghost"
                  style={{ width: '100%', justifyContent: 'center', marginTop: 'var(--space-2)', fontSize: 'var(--text-xs)' }}
                  onClick={handleApply}
                >
                  ✓ Apply to Simulation
                </button>
              </>
            ) : (
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No valid solution found.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
