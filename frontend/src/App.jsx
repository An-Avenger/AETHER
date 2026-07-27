// ═══════════════════════════════════════════════════════════════════
// AETHER — Root App Component  (FIXED)
// Ensures only ONE scene is ever mounted at a time to prevent
// the "canvas has existing context of a different type" error.
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import Header         from './components/ui/Header';
import Sidebar        from './components/ui/Sidebar';
import Dashboard      from './components/dashboard/Dashboard';
import Viewport       from './components/scene/Viewport';
import NotificationStack from './components/ui/NotificationStack';
import BootScreen     from './components/ui/BootScreen';
import AIPanel        from './components/ui/AIPanel';
import useUIStore     from './store/uiStore';
// ── Extension Modules (lazy, guarded by feature flags) ───────────────
import ReversePhysicsPanel from './modules/physics/ReversePhysicsPanel';
import TimelinePanel       from './modules/timeline/TimelinePanel';
import GravWavePanel       from './modules/gravwaves/GravWavePanel';
import PerformanceMonitor  from './modules/performance/PerformanceMonitor';
import EventDetectorMount  from './modules/events/EventDetectorMount';
import ReportPanel         from './modules/report/ReportPanel';
import BinaryControlPanel  from './modules/binary/BinaryControlPanel';
import ExperimentPanel     from './modules/experiments/ExperimentPanel';

import './styles/design-system.css';
import './styles/layout.css';

// ── 3-panel shell ─────────────────────────────────────────────────
function AppShell() {
  const { panels, togglePanel } = useUIStore();

  return (
    <div
      className="app-shell"
      style={{
        gridTemplateColumns: [
          panels.sidebar   ? 'var(--sidebar-width)'    : '0px',
          '1fr',
          panels.ai        ? '340px'                   : '0px',
          panels.dashboard ? 'var(--dashboard-width)'  : '0px',
        ].join(' '),
        transition: 'grid-template-columns 0.3s ease',
      }}
    >
      {/* Header — spans full width */}
      <div className="app-header"><Header /></div>

      {/* Left Sidebar */}
      <div className="app-sidebar" style={{ display: panels.sidebar ? '' : 'none' }}>
        <Sidebar />
      </div>

      {/* Centre Viewport — ALWAYS mounted so WebGL context is never destroyed */}
      <div className="app-viewport">
        <Viewport />
        <button 
          className="panel-toggle-btn left" 
          onClick={() => togglePanel('sidebar')}
          title="Toggle Controls"
        >
          {panels.sidebar ? '⟨' : '⟩'}
        </button>
        <button 
          className="panel-toggle-btn right" 
          onClick={() => togglePanel('dashboard')}
          title="Toggle Dashboard"
        >
          {panels.dashboard ? '⟩' : '⟨'}
        </button>
      </div>

      {/* Independent AI Panel */}
      <div style={{ display: panels.ai ? '' : 'none', overflow: 'hidden' }}>
        <AIPanel />
      </div>

      {/* Right Dashboard */}
      <div className="app-dashboard" style={{ display: panels.dashboard ? '' : 'none' }}>
        <Dashboard />
      </div>

      {/* ── Extension Module Panels (feature-flagged, zero cost when off) ── */}
      <ReversePhysicsPanel />
      <TimelinePanel />
      <GravWavePanel />
      <PerformanceMonitor />
      <EventDetectorMount />
      <ReportPanel />
      <BinaryControlPanel />
      <ExperimentPanel />
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────────
export default function App() {
  const { showSplash } = useUIStore();

  return (
    <>
      {/* CRT / scanline aesthetic overlays */}
      <div className="scan-line-overlay" aria-hidden="true" />
      <div className="crt-overlay"       aria-hidden="true" />
      <div className="cosmic-sheen" aria-hidden="true" />

      {/* Always render AppShell so WebGL canvas initializes & preloads in background */}
      <AppShell />

      {/* Cinematic Boot Screen Overlay */}
      {showSplash && <BootScreen />}

      {/* Notifications rendered outside so they survive the swap */}
      <NotificationStack />
    </>
  );
}
