// ═══════════════════════════════════════════════════════════════════
// AETHER — Notification System
// ═══════════════════════════════════════════════════════════════════

import React from 'react';
import useUIStore from '../../store/uiStore';

const TYPE_STYLES = {
  info:    { border: 'rgba(0,180,216,0.4)',  bg: 'rgba(0,30,50,0.90)',  icon: 'ℹ', color: 'var(--color-primary-300)' },
  success: { border: 'rgba(0,255,136,0.4)',  bg: 'rgba(0,30,20,0.90)',  icon: '✓', color: 'var(--color-success)' },
  warning: { border: 'rgba(255,204,0,0.4)',  bg: 'rgba(30,25,0,0.90)',  icon: '⚠', color: 'var(--color-warning)' },
  error:   { border: 'rgba(255,51,102,0.4)', bg: 'rgba(30,0,10,0.90)',  icon: '✕', color: 'var(--color-danger)' },
};

export default function NotificationStack() {
  const { notifications, dismissNotification } = useUIStore();

  return (
    <div style={{
      position: 'fixed',
      bottom: 'var(--space-6)',
      left: '50%',
      transform: 'translateX(-50%)',
      display: 'flex',
      flexDirection: 'column-reverse',
      gap: 'var(--space-2)',
      zIndex: 'var(--z-overlay)',
      pointerEvents: 'none',
      minWidth: 320,
    }}>
      {notifications.map((notif) => {
        const style = TYPE_STYLES[notif.type] || TYPE_STYLES.info;
        return (
          <div
            key={notif.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              padding: 'var(--space-3) var(--space-4)',
              background: style.bg,
              border: `1px solid ${style.border}`,
              borderRadius: 'var(--radius-md)',
              backdropFilter: 'blur(16px)',
              pointerEvents: 'all',
              animation: 'fadeIn 0.25s ease both',
              boxShadow: `0 4px 20px rgba(0,0,0,0.5), 0 0 0 1px ${style.border}`,
            }}
          >
            <span style={{ color: style.color, fontSize: 'var(--text-md)', flexShrink: 0 }}>
              {style.icon}
            </span>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-sm)',
              color: 'var(--text-primary)',
              flex: 1,
            }}>
              {notif.message}
            </span>
            <button
              onClick={() => dismissNotification(notif.id)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', fontSize: 'var(--text-md)',
                lineHeight: 1, padding: 0, flexShrink: 0,
              }}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
