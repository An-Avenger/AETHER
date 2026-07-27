// ═══════════════════════════════════════════════════════════════════
// AETHER — Explainable Physics Tooltip
// Wraps UI elements and displays an educational popup on hover.
// Includes a simple LaTeX renderer (using Katex or SVG fallback - here we use plain text/unicode math for zero-dependency simplicity).
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useRef, useEffect } from 'react';
import useUIStore from '../../store/uiStore';
import { PHYSICS_EQUATIONS } from './physicsEquations';

export default function ExplainableValue({ conceptId, children }) {
  const { features } = useUIStore();
  const [isHovered, setIsHovered] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const wrapperRef = useRef(null);

  // If feature flag is off, just render children directly.
  if (!features?.explainer) {
    return <>{children}</>;
  }

  const data = PHYSICS_EQUATIONS[conceptId];
  if (!data) return <>{children}</>;

  const handleMouseEnter = () => {
    if (wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top - 10,
        left: rect.left + rect.width / 2,
      });
    }
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  return (
    <>
      <span
        ref={wrapperRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{
          cursor: 'help',
          borderBottom: '1px dashed rgba(0, 180, 216, 0.4)',
          position: 'relative',
        }}
      >
        {children}
      </span>

      {isHovered && (
        <div
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left,
            transform: 'translate(-50%, -100%)',
            zIndex: 9999,
            width: 280,
            background: 'rgba(3, 3, 18, 0.98)',
            border: '1px solid rgba(0, 180, 216, 0.5)',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.8), 0 0 20px rgba(0,180,216,0.2)',
            padding: 'var(--space-3)',
            pointerEvents: 'none',
            fontFamily: 'var(--font-ui)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-accent)', marginBottom: 'var(--space-2)' }}>
            {data.title}
          </div>
          
          <div style={{ 
            background: 'rgba(255,255,255,0.05)', 
            padding: 'var(--space-2)', 
            borderRadius: 'var(--radius-sm)',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--text-primary)',
            textAlign: 'center',
            marginBottom: 'var(--space-2)'
          }}>
            {/* Simple math display instead of full Katex for zero deps */}
            {data.latex}
          </div>

          <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>
            {data.description}
          </div>

          <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: 'var(--space-2)' }}>
            {data.variables.map((v, i) => (
              <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: 2 }}>
                <span style={{ color: 'var(--color-primary-300)', fontFamily: 'var(--font-mono)', fontSize: '10px' }}>{v.symbol}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '10px' }}>{v.meaning}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
