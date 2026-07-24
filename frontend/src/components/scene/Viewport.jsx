// ═══════════════════════════════════════════════════════════════════
// AETHER — Viewport Component (Milestone 2)
// Hosts the Three.js R3F canvas and all HUD overlays
// ═══════════════════════════════════════════════════════════════════

import React, { useRef, useEffect } from 'react';
import AetherCanvas from './AetherCanvas';
import HUD from '../ui/HUD';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';

// ── AI Float Button ───────────────────────────────────────────────
function AIFloatButton() {
  const { togglePanel } = useUIStore();
  const { params } = useSimulationStore();
  const isActive = params.aiAssistanceMode !== 'off';

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 48,
        right: 16,
        zIndex: 'var(--z-hud)',
        pointerEvents: 'all',
      }}
    >
      <button
        id="btn-ai-float"
        onClick={() => togglePanel('ai')}
        title="Open AI Assistant"
        style={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #1a0030, #003d5c)',
          border: `2px solid ${isActive ? 'var(--color-purple-300)' : 'var(--glass-border)'}`,
          color: 'white',
          fontSize: 20,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: isActive ? 'var(--shadow-glow-purple)' : 'none',
          transition: 'all var(--transition-spring)',
        }}
      >
        ✦
      </button>
    </div>
  );
}

// ── Screenshot flash ──────────────────────────────────────────────
function ScreenshotFlash() {
  const { screenshotFlash } = useUIStore();
  if (!screenshotFlash) return null;
  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      background: 'white',
      opacity: 0.15,
      pointerEvents: 'none',
      zIndex: 999,
      animation: 'fadeIn 0.1s ease both',
    }} />
  );
}

// ── Main Viewport ─────────────────────────────────────────────────
export default function Viewport() {
  return (
    <div
      id="viewport"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#00000f',
      }}
    >
      {/* ── Three.js R3F Canvas ── */}
      <AetherCanvas style={{ position: 'absolute', inset: 0 }} />

      {/* ── HUD Overlay ── */}
      <HUD />

      {/* ── AI Float Button ── */}
      <AIFloatButton />

      {/* ── Screenshot flash ── */}
      <ScreenshotFlash />
    </div>
  );
}
