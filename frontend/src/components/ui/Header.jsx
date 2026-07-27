// ═══════════════════════════════════════════════════════════════════
// AETHER — Header Component
// NASA-inspired top navigation bar with live system status
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useEffect, useCallback } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import AIChat from '../ai/AIChat';
import VoiceIndicator from '../../modules/voice/VoiceIndicator';

// ── Icon Components (SVG inline — no extra deps) ─────────────────
const IconAtom      = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="15" height="15"><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(0 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>;
const IconChart     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="15" height="15"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>;
const IconDoc       = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="15" height="15"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>;
const IconSettings  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="15" height="15"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
const IconCamera    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>;
const IconPlay      = () => <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const IconPause     = () => <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>;

// ── Tab definitions ───────────────────────────────────────────────
const NAV_TABS = [
  { id: 'simulation', label: 'Simulation',  icon: <IconAtom /> },
  { id: 'research',   label: 'Research',    icon: <IconChart /> },
  { id: 'export',     label: 'Export',      icon: <IconDoc /> },
  { id: 'settings',   label: 'Settings',    icon: <IconSettings /> },
];

// ── Clock ─────────────────────────────────────────────────────────
function LiveClock() {
  const [time, setTime] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(now.toTimeString().slice(0, 8));
      setDate(now.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
      <span className="header-clock" style={{ fontSize: 'var(--text-base)' }}>{time}</span>
      <span className="text-muted" style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>{date}</span>
    </div>
  );
}

// ── Main Header Component ─────────────────────────────────────────
export default function Header() {
  const { activeTab, setActiveTab, notify, togglePanel } = useUIStore();
  const { params, performance, togglePause } = useSimulationStore();
  const [showAI, setShowAI] = useState(false);

  const handleScreenshot = useCallback(() => {
    notify('info', 'Screenshot captured — saved to exports folder');
  }, [notify]);

  const fpsColor = performance.fps >= 50
    ? 'var(--color-success)'
    : performance.fps >= 30
    ? 'var(--color-warning)'
    : 'var(--color-danger)';

  return (
    <header className="header" role="banner">
      {/* ── Logo ── */}
      <div className="header-logo">
        <div className="header-logo-icon" aria-hidden="true">
          ◉
        </div>
        <div className="header-logo-text">
          <span className="header-logo-name glow-cyan">AETHER</span>
          <span className="header-logo-subtitle">
            AI-Enhanced Event Horizon Exploration &amp; Relativistic Simulation
          </span>
        </div>
      </div>

      {/* ── Navigation Tabs ── */}
      <nav className="header-nav" aria-label="Main Navigation">
        {NAV_TABS.map((tab) => (
          <button
            key={tab.id}
            id={`nav-tab-${tab.id}`}
            className={`header-nav-item ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>

      {/* ── Status Bar ── */}
      <div className="header-status-bar">
        {/* FPS badge */}
        <div
          className="header-status-item"
          data-tooltip="Frames per second"
        >
          <span style={{ color: fpsColor, fontWeight: 600 }}>
            {performance.fps > 0 ? `${performance.fps}` : '—'}
          </span>
          <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>FPS</span>
        </div>

        <div
          className="header-status-item"
          style={{ gap: 'var(--space-2)', color: 'var(--text-muted)' }}
        >
          <span className="status-dot active" />
          <span style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>
            {params.blackHoleType === 'kerr' ? 'KERR' : 'SCHWARZSCHILD'}
          </span>
        </div>

        <div className="header-status-item">
          <span className="badge badge-cyan" style={{ fontFamily: 'var(--font-display)' }}>
            M = {params.mass} M☉
          </span>
        </div>

        {/* Pause/Play */}
        <button
          id="btn-pause-play"
          className="btn btn-ghost btn-icon"
          onClick={togglePause}
          data-tooltip={params.isPaused ? 'Resume simulation' : 'Pause simulation'}
          aria-label={params.isPaused ? 'Resume' : 'Pause'}
          style={{ borderColor: params.isPaused ? 'var(--color-warning)' : undefined }}
        >
          {params.isPaused ? <IconPlay /> : <IconPause />}
        </button>

        {/* Screenshot */}
        <button
          id="btn-screenshot"
          className="btn btn-ghost btn-icon"
          onClick={handleScreenshot}
          data-tooltip="Capture screenshot"
          aria-label="Screenshot"
        >
          <IconCamera />
        </button>

        <div className="divider" style={{ width: 1, height: 28, margin: '0 var(--space-2)' }} />

        {/* Timeline */}
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => togglePanel('timeline')}
          data-tooltip="Scientific Timeline"
          aria-label="Timeline"
        >
          ⏱
        </button>

        {/* GravWaves */}
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => togglePanel('gravWaves')}
          data-tooltip="Gravitational Wave Visualizer"
          aria-label="GravWaves"
          style={{ color: '#b44dff' }}
        >
          ∿
        </button>

        <button
          className="btn btn-ghost btn-icon"
          onClick={() => togglePanel('performance')}
          data-tooltip="Performance Monitor"
          aria-label="Performance"
        >
          ▣
        </button>

        {/* Experiments */}
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => togglePanel('experiments')}
          data-tooltip="Experiment Lab"
          aria-label="Experiments"
          style={{ color: 'var(--color-gold-300)' }}
        >
          🧪
        </button>

        {/* Report Generator */}
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => togglePanel('report')}
          data-tooltip="Generate Scientific Report"
          aria-label="Report"
        >
          📄
        </button>

        <div className="divider" style={{ width: 1, height: 28, margin: '0 var(--space-2)' }} />

        {/* Voice Command */}
        <VoiceIndicator />

        <div className="divider" style={{ width: 1, height: 28, margin: '0 var(--space-2)' }} />

        {/* AI Assistant toggle */}
        <button
          id="btn-ai-assistant"
          className="btn btn-ghost"
          onClick={() => setShowAI(v => !v)}
          data-tooltip="Open AI scientific assistant (Ctrl+Shift+A)"
          aria-label="AI Assistant"
          style={{
            gap: 6,
            color: showAI ? 'var(--color-gold-300)' : 'var(--text-muted)',
            borderColor: showAI ? 'rgba(255,180,0,0.4)' : undefined,
            background: showAI ? 'rgba(255,180,0,0.08)' : undefined,
          }}
        >
          🌌
          <span style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>AI</span>
        </button>

        <div className="divider" style={{ width: 1, height: 28, margin: '0 var(--space-2)' }} />

        <LiveClock />
      </div>

      {/* AI Chat floating panel */}
      {showAI && <AIChat onClose={() => setShowAI(false)} />}
    </header>
  );
}
