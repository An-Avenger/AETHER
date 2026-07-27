// ═══════════════════════════════════════════════════════════════════
// AETHER — Advanced Performance Monitor
// Expands the FPS chip into a detailed performance panel.
// ═══════════════════════════════════════════════════════════════════

import React, { useEffect, useRef } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';

const HISTORY_LEN = 60;

export default function PerformanceMonitor() {
  const { panels, closePanel } = useUIStore();
  const performance = useSimulationStore(s => s.performance);
  const historyRef = useRef([]);
  const canvasRef  = useRef(null);

  useEffect(() => {
    if (!panels.performance) return;
    historyRef.current.push(performance.fps ?? 0);
    if (historyRef.current.length > HISTORY_LEN) historyRef.current.shift();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, W, H);

    // 60 FPS reference line
    ctx.beginPath();
    ctx.moveTo(0, H * (1 - 60 / 120));
    ctx.lineTo(W, H * (1 - 60 / 120));
    ctx.strokeStyle = 'rgba(0, 180, 216, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // FPS graph
    const history = historyRef.current;
    ctx.beginPath();
    history.forEach((fps, i) => {
      const x = (i / (HISTORY_LEN - 1)) * W;
      const y = H * (1 - Math.min(fps, 120) / 120);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(0,180,216,0.3)');
    grad.addColorStop(1, 'rgba(0,180,216,1)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [performance.fps, panels.performance]);

  if (!panels.performance) return null;

  const fps = performance.fps ?? 0;
  const ft  = performance.frameTime ?? 0;
  const fpsColor = fps >= 50 ? '#00ff88' : fps >= 30 ? '#ffb347' : '#ff4444';

  return (
    <div
      id="performance-monitor"
      style={{
        position: 'fixed',
        top: 60,
        right: 20,
        zIndex: 190,
        width: 300,
        background: 'rgba(3, 3, 18, 0.97)',
        border: '1px solid rgba(0, 180, 216, 0.3)',
        borderRadius: 'var(--radius-lg)',
        backdropFilter: 'blur(20px)',
        overflow: 'hidden',
      }}
      role="dialog"
      aria-label="Performance Monitor"
    >
      {/* Header */}
      <div style={{
        padding: 'var(--space-2) var(--space-3)',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xs)', letterSpacing: '0.12em', color: 'var(--text-muted)' }}>
          ▣ PERFORMANCE
        </span>
        <button className="btn btn-ghost btn-icon" style={{ width: 20, height: 20, fontSize: 10 }} onClick={() => closePanel('performance')} aria-label="Close">✕</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, borderBottom: '1px solid var(--glass-border)' }}>
        {[
          { label: 'FPS', value: fps, color: fpsColor },
          { label: 'Frame Time', value: `${ft.toFixed(1)} ms`, color: 'var(--text-data)' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ padding: 'var(--space-2) var(--space-3)', borderRight: '1px solid var(--glass-border)', textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{label}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', color, fontWeight: 700 }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Graph */}
      <div style={{ padding: 'var(--space-2)', position: 'relative' }}>
        <canvas ref={canvasRef} width={276} height={60} style={{ width: '100%', borderRadius: 4 }} />
        <div style={{ position: 'absolute', top: 8, left: 12, fontSize: '10px', color: 'rgba(0,180,216,0.4)' }}>60 FPS</div>
        <div style={{ position: 'absolute', bottom: 8, right: 8, fontSize: '9px', color: 'var(--text-muted)' }}>60 frames</div>
      </div>
    </div>
  );
}
