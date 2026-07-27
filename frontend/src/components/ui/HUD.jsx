// ═══════════════════════════════════════════════════════════════════
// AETHER — HUD Overlay Component
// Transparent overlay showing live physics, coordinates, compass
// ═══════════════════════════════════════════════════════════════════

import React, { useEffect, useState } from 'react';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';
import ExplainableValue from '../../modules/explainer/EquationTooltip';

// ── Corner decoration ─────────────────────────────────────────────
function CornerFrame() {
  const s = {
    position: 'absolute',
    width: 16,
    height: 16,
    borderColor: 'rgba(0, 180, 216, 0.5)',
    borderStyle: 'solid',
  };
  return (
    <>
      <div style={{ ...s, top: 12, left: 12, borderWidth: '1px 0 0 1px' }} />
      <div style={{ ...s, top: 12, right: 12, borderWidth: '1px 1px 0 0' }} />
      <div style={{ ...s, bottom: 12, left: 12, borderWidth: '0 0 1px 1px' }} />
      <div style={{ ...s, bottom: 12, right: 12, borderWidth: '0 1px 1px 0' }} />
    </>
  );
}

// ── FPS Counter ───────────────────────────────────────────────────
function FPSDisplay({ fps }) {
  const color = fps >= 50 ? '#00ff88' : fps >= 30 ? '#ffcc00' : '#ff3366';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: 'var(--text-xl)',
        fontWeight: 700,
        color,
        textShadow: `0 0 10px ${color}`,
        lineHeight: 1,
        letterSpacing: '0.06em',
      }}>
        {fps > 0 ? fps : '—'}
      </div>
      <div style={{
        fontSize: 'var(--text-xs)',
        fontFamily: 'var(--font-mono)',
        color: 'var(--text-muted)',
        letterSpacing: '0.10em',
      }}>
        FPS
      </div>
    </div>
  );
}

// ── Coordinates ───────────────────────────────────────────────────
function CoordinatesDisplay({ params }) {
  const toDeg = (rad) => ((rad * 180) / Math.PI).toFixed(1);
  return (
    <div className="hud-chip" style={{
      fontFamily: 'var(--font-mono)',
      fontSize: 'var(--text-xs)',
      color: 'var(--text-secondary)',
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
      padding: '8px 10px',
      minWidth: 110,
    }}>
      <div style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: 9 }}>Telemetry</div>
      <div><span style={{ color: 'var(--text-muted)' }}>r: </span>{params.cameraRadius?.toFixed(2)} rₛ</div>
      <div><span style={{ color: 'var(--text-muted)' }}>θ: </span>{toDeg(params.cameraTheta)}°</div>
      <div><span style={{ color: 'var(--text-muted)' }}>φ: </span>{toDeg(params.cameraPhi)}°</div>
    </div>
  );
}

// ── Crosshair ────────────────────────────────────────────────────
function Crosshair() {
  return (
    <div style={{
      position: 'absolute', top: '50%', left: '50%',
      transform: 'translate(-50%, -50%)',
      width: 24, height: 24,
      pointerEvents: 'none',
    }}>
      <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, background: 'rgba(0,180,216,0.4)', transform: 'translateY(-50%)' }} />
      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'rgba(0,180,216,0.4)', transform: 'translateX(-50%)' }} />
      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 4, height: 4, borderRadius: '50%',
        border: '1px solid rgba(0,180,216,0.7)',
      }} />
    </div>
  );
}

// ── Status Ribbon ─────────────────────────────────────────────────
function StatusRibbon({ physics, params, runtime }) {
  const items = [
    { label: 'rₛ', value: `${(physics.schwarzschildRadiusKm || 0).toFixed(2)} km`, concept: 'schwarzschildRadius' },
    { label: 'r_ph', value: `${((physics.photonSphereRadius || 0) / 1000).toFixed(2)} km`, concept: 'photonSphere' },
    { label: 'Δt/Δt₀', value: (physics.timeDilationFactor || 0).toFixed(6), concept: 'timeDilation' },
    { label: 'z', value: isFinite(physics.redshift) ? (physics.redshift || 0).toFixed(5) : '∞', concept: 'redshift' },
    { label: 'vₑₛc', value: `${((physics.escapeVelocityFractionC || 0) * 100).toFixed(2)}% c`, concept: 'escapeVelocity' },
    { label: 'M', value: `${params.mass} M☉`, concept: null },
    { label: 'Type', value: params.blackHoleType === 'kerr' ? `KERR (a=${params.spin.toFixed(3)})` : 'SCHWARZSCHILD', concept: null },
    { label: 'Quality', value: params.renderQuality.toUpperCase(), concept: null },
  ];

  return (
    <div style={{
      position: 'absolute',
      bottom: 0, left: 0, right: 0,
      height: 28,
      background: 'rgba(0,4,12,0.90)',
      borderTop: '1px solid var(--glass-border)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 var(--space-4)',
      gap: 'var(--space-5)',
      overflow: 'hidden',
    }}>
      {items.map((item) => (
        <div key={item.label} style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          flexShrink: 0,
        }}>
          <span style={{
            fontSize: 9,
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-muted)',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
          }}>
            {item.label}
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            fontWeight: 600,
            color: 'var(--text-data)',
          }}>
            {item.concept ? (
              <ExplainableValue conceptId={item.concept}>{item.value}</ExplainableValue>
            ) : (
              item.value
            )}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Main HUD ─────────────────────────────────────────────────────
export default function HUD() {
  const { physics, performance, runtime, params } = useSimulationStore();
  const { hud, togglePanel } = useUIStore();

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 'var(--z-hud)',
      }}
      aria-hidden="true"
    >
      {/* Corner frame decorations */}
      <CornerFrame />

      {/* Top-left: FPS */}
      {hud.fps && (
        <div style={{ position: 'absolute', top: 16, left: 16, pointerEvents: 'auto' }}>
          <button 
            className="hud-chip" 
            style={{ padding: '10px 12px', minWidth: 96, cursor: 'pointer', background: 'rgba(3, 3, 14, 0.4)', border: '1px solid rgba(0, 180, 216, 0.2)' }}
            onClick={() => togglePanel('performance')}
            title="Open Performance Monitor"
          >
            <FPSDisplay fps={performance.fps} />
          </button>
        </div>
      )}

      {/* Top-right: Coordinates */}
      {hud.coordinates && (
        <div style={{ position: 'absolute', top: 16, right: 16 }}>
          <CoordinatesDisplay params={params} />
        </div>
      )}

      {/* Bottom-left: Simulation label */}
      <div style={{ position: 'absolute', bottom: 40, left: 16 }}>
        <div className="hud-chip" style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          padding: '8px 10px',
        }}>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: 8,
            letterSpacing: '0.20em',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
          }}>
            AETHER v1.0
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            color: 'var(--color-success)',
            display: 'flex',
            alignItems: 'center',
            gap: 5,
          }}>
            <div style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--color-success)', boxShadow: '0 0 5px var(--color-success)' }} />
            {params.isPaused ? 'PAUSED' : 'SIMULATING'}
          </div>
        </div>
      </div>

      {/* Bottom-right: Mode badges */}
      <div style={{ position: 'absolute', bottom: 40, right: 16, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
        <div className="hud-chip" style={{
          padding: '4px 8px',
          fontFamily: 'var(--font-display)',
          fontSize: 8,
          letterSpacing: '0.18em',
          color: 'var(--color-primary-300)',
        }}>
          {params.blackHoleType.toUpperCase()}
        </div>
        <div className="hud-chip" style={{
          padding: '4px 8px',
          fontFamily: 'var(--font-display)',
          fontSize: 8,
          letterSpacing: '0.18em',
          color: 'var(--color-purple-300)',
        }}>
          AI: {params.aiAssistanceMode.toUpperCase()}
        </div>
      </div>

      {/* Center crosshair */}
      {hud.crosshair && <Crosshair />}

      {/* Bottom status ribbon */}
      {hud.statusRibbon && (
        <StatusRibbon physics={physics} params={params} runtime={runtime} />
      )}
    </div>
  );
}
