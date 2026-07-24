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
import SplashScreen   from './components/ui/SplashScreen';
import AIPanel        from './components/ui/AIPanel';
import useUIStore     from './store/uiStore';

import './styles/design-system.css';
import './styles/layout.css';

// ── 3-panel shell ─────────────────────────────────────────────────
function AppShell() {
  const { panels } = useUIStore();

  return (
    <div
      className="app-shell"
      style={{
        gridTemplateColumns: [
          panels.sidebar   ? 'var(--sidebar-width)'    : '0px',
          '1fr',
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
      <div className="app-viewport"><Viewport /></div>

      {/* Right Dashboard */}
      <div className="app-dashboard" style={{ display: panels.dashboard ? '' : 'none' }}>
        <Dashboard />
      </div>

      {/* Independent AI Panel */}
      <AIPanel />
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

      {/* Splash always unmounts cleanly — no concurrent R3F canvas */}
      {showSplash ? <SplashScreen /> : <AppShell />}

      {/* Notifications rendered outside so they survive the swap */}
      <NotificationStack />
    </>
  );
}
