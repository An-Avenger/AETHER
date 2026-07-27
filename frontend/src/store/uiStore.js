// ═══════════════════════════════════════════════════════════════════
// AETHER — UI State Store (Zustand)
// Manages panel visibility, active views, notifications, modals
// ═══════════════════════════════════════════════════════════════════

import { create } from 'zustand';

const useUIStore = create((set, get) => ({
  // Panel visibility
  panels: {
    sidebar: true,
    dashboard: true,
    ai: false,
    research: false,
    help: false,
    reversePhysics: false,
    timeline: false,
    gravWaves: false,
    performance: false,
    report: false,
    experiments: false,
    binary: false,
  },

  // Feature flags — when false, module returns null, zero cost
  features: {
    eventDetector: true,
    explainer: true,
    hawking: false,
    performanceMonitor: false,
    binary: false,
    voice: true,
  },

  // Active navigation tab
  activeTab: 'simulation',          // 'simulation' | 'research' | 'export' | 'settings'

  // Active sidebar section
  activeSidebarSection: 'blackhole', // 'blackhole' | 'disk' | 'camera' | 'render' | 'ai'

  // HUD elements visibility
  hud: {
    fps: true,
    crosshair: false,
    coordinates: true,
    statusRibbon: true,
    compass: true,
  },

  // Notifications
  notifications: [],
  nextNotifId: 1,

  // Loading / splash
  showSplash: true,

  // Screenshot overlay
  screenshotFlash: false,

  // ── Actions ──────────────────────────────────────────────────

  togglePanel: (panelKey) => {
    set((state) => ({
      panels: {
        ...state.panels,
        [panelKey]: !state.panels[panelKey],
      },
    }));
  },

  openPanel: (panelKey) => {
    set((state) => ({
      panels: { ...state.panels, [panelKey]: true },
    }));
  },

  closePanel: (panelKey) => {
    set((state) => ({
      panels: { ...state.panels, [panelKey]: false },
    }));
  },

  setActiveTab: (tab) => set({ activeTab: tab }),

  setActiveSidebarSection: (section) => set({ activeSidebarSection: section }),

  toggleHudElement: (key) => {
    set((state) => ({
      hud: { ...state.hud, [key]: !state.hud[key] },
    }));
  },

  /**
   * Push a notification
   * @param {'info'|'success'|'warning'|'error'} type
   * @param {string} message
   * @param {number} durationMs
   */
  notify: (type, message, durationMs = 4000) => {
    const id = get().nextNotifId;
    set((state) => ({
      nextNotifId: id + 1,
      notifications: [
        ...state.notifications,
        { id, type, message, timestamp: Date.now() },
      ],
    }));
    if (durationMs > 0) {
      setTimeout(() => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      }, durationMs);
    }
    return id;
  },

  dismissNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },

  dismissSplash: () => set({ showSplash: false }),

  triggerScreenshotFlash: () => {
    set({ screenshotFlash: true });
    setTimeout(() => set({ screenshotFlash: false }), 300);
  },
}));

export default useUIStore;
