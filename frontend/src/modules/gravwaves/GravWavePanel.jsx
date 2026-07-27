// ═══════════════════════════════════════════════════════════════════
// AETHER — Gravitational Wave Visualizer Panel
// Animated canvas showing spacetime ripple rings and LIGO-style waveform
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useEffect, useCallback } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import { estimateGravWaveParams } from './gravWavePhysics';

function formatFreq(f) {
  if (f < 1) return `${(f * 1000).toFixed(2)} mHz`;
  if (f < 1000) return `${f.toFixed(2)} Hz`;
  return `${(f / 1000).toFixed(2)} kHz`;
}
function formatTime(s) {
  if (s < 60) return `${s.toFixed(1)} s`;
  if (s < 3600) return `${(s / 60).toFixed(1)} min`;
  if (s < 86400 * 365) return `${(s / 3600).toFixed(1)} hr`;
  if (s < 86400 * 365 * 1e6) return `${(s / (86400 * 365)).toExponential(2)} yr`;
  return `${(s / (86400 * 365 * 1e9)).toExponential(2)} Gyr`;
}
function formatStrain(h) {
  return h.toExponential(2);
}

export default function GravWavePanel() {
  const { panels, closePanel } = useUIStore();
  const params = useSimulationStore(s => s.params);
  const canvasRef = useRef(null);
  const animRef   = useRef(null);
  const tRef      = useRef(0);

  const { fGW, strainH, tauMerge, chirpMass } = estimateGravWaveParams(params.mass, params.spin);

  // ── Animate ripple rings + waveform ──────────────────────────────
  const draw = useCallback((canvas, t) => {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = 'rgba(3, 3, 14, 0.95)';
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.35, cy = H * 0.5;
    const maxRings = 8;
    const period = fGW > 0 ? 1 / fGW : 2;
    const speed = Math.min(60, fGW * 30 + 10); // px per second

    // ── Ripple rings ─────────────────────────────────────────────
    for (let i = 0; i < maxRings; i++) {
      const phase = ((t * speed + i * 40) % (W * 0.7));
      const alpha = Math.max(0, 1 - phase / (W * 0.65));
      const r = phase;

      // Alternate cyan/purple rings
      const color = i % 2 === 0 ? `rgba(0, 180, 216, ${alpha * 0.7})` : `rgba(180, 77, 255, ${alpha * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // ── Central BH dot ───────────────────────────────────────────
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 18);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.3, 'rgba(0,180,216,0.6)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();

    // ── Waveform ─────────────────────────────────────────────────
    const waveX = W * 0.58, waveW = W * 0.38, waveY = H * 0.5;
    const amp = Math.min(H * 0.25, 60);
    const omega = fGW > 0 ? (2 * Math.PI * fGW) : (Math.PI);

    ctx.beginPath();
    ctx.moveTo(waveX, waveY);
    for (let px = 0; px <= waveW; px++) {
      const xFrac = px / waveW;
      const envelope = Math.pow(xFrac, 0.5); // chirp build-up
      const y = waveY - amp * envelope * Math.sin(omega * (xFrac * 2 + t));
      if (px === 0) ctx.moveTo(waveX + px, y);
      else ctx.lineTo(waveX + px, y);
    }
    ctx.strokeStyle = 'rgba(0, 180, 216, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Axis
    ctx.beginPath();
    ctx.moveTo(waveX, waveY);
    ctx.lineTo(waveX + waveW, waveY);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Labels
    ctx.fillStyle = 'rgba(0, 180, 216, 0.7)';
    ctx.font = '10px monospace';
    ctx.fillText('h(t)', waveX, waveY - amp - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillText('t →', waveX + waveW - 18, waveY + 14);
  }, [fGW]);

  useEffect(() => {
    if (!panels.gravWaves) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let last = performance.now();
    const loop = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      tRef.current += dt;
      draw(canvas, tRef.current);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [panels.gravWaves, draw]);

  if (!panels.gravWaves) return null;

  return (
    <div
      id="grav-wave-panel"
      style={{
        position: 'fixed',
        top: '50%',
        right: 20,
        transform: 'translateY(-50%)',
        zIndex: 185,
        width: 440,
        background: 'rgba(3, 3, 18, 0.97)',
        border: '1px solid rgba(180, 77, 255, 0.35)',
        borderRadius: 'var(--radius-lg)',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 0 50px rgba(180, 77, 255, 0.12)',
        overflow: 'hidden',
      }}
      role="dialog"
      aria-label="Gravitational Wave Visualizer"
    >
      {/* Header */}
      <div style={{
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(180, 77, 255, 0.05)',
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xs)', fontWeight: 700, letterSpacing: '0.14em', color: '#b44dff' }}>
          ∿ GRAVITATIONAL WAVE VISUALIZER
        </div>
        <button className="btn btn-ghost btn-icon" onClick={() => closePanel('gravWaves')} aria-label="Close">✕</button>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={440}
        height={160}
        style={{ display: 'block', width: '100%' }}
      />

      {/* Metrics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: 0,
        borderTop: '1px solid var(--glass-border)',
      }}>
        {[
          { label: 'GW Frequency', value: formatFreq(fGW) },
          { label: 'Strain h (1 Mpc)', value: formatStrain(strainH) },
          { label: 'Time to Merge', value: formatTime(tauMerge) },
        ].map(({ label, value }) => (
          <div key={label} style={{ padding: 'var(--space-3)', borderRight: '1px solid var(--glass-border)', textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: '#b44dff', fontWeight: 600 }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{
        padding: 'var(--space-2) var(--space-4)',
        fontSize: '10px',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        background: 'rgba(0,0,0,0.2)',
        textAlign: 'center',
      }}>
        Chirp mass M_c = {chirpMass.toFixed(2)} M☉ · Equal-mass binary at 10×r_ISCO (Peters 1964 approx.)
      </div>
    </div>
  );
}
