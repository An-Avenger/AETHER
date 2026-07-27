// ═══════════════════════════════════════════════════════════════════
// AETHER — Report Panel (Floating UI)
// Configure and generate scientific PDF reports
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useCallback } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import { downloadReport } from './reportGenerator';

export default function ReportPanel() {
  const { panels, closePanel } = useUIStore();
  const { params, physics, runtime } = useSimulationStore();
  const notify = useUIStore(s => s.notify);

  const [title, setTitle] = useState('AETHER Simulation Report');
  const [author, setAuthor] = useState('');
  const [notes, setNotes] = useState('');
  const [includeEquations, setIncludeEquations] = useState(true);
  const [generating, setGenerating] = useState(false);

  const handleGenerate = useCallback(() => {
    setGenerating(true);
    try {
      const filename = downloadReport(params, physics, runtime, {
        title,
        author: author || 'AETHER Platform',
        notes,
        includeEquations,
      });
      notify('success', `Report saved: ${filename}`, 5000);
    } catch (err) {
      notify('error', `Report generation failed: ${err.message}`, 6000);
    } finally {
      setGenerating(false);
    }
  }, [params, physics, runtime, title, author, notes, includeEquations, notify]);

  if (!panels.report) return null;

  const inputStyle = {
    width: '100%',
    padding: 'var(--space-2) var(--space-3)',
    background: 'rgba(0,4,12,0.8)',
    border: '1px solid var(--glass-border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 'var(--text-xs)',
    outline: 'none',
    transition: 'border-color 0.2s ease',
  };

  return (
    <div
      id="report-panel"
      style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 200,
        width: 420,
        background: 'rgba(3, 3, 18, 0.98)',
        border: '1px solid rgba(0, 180, 216, 0.3)',
        borderRadius: 'var(--radius-lg)',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 0 60px rgba(0, 180, 216, 0.1), 0 20px 40px rgba(0,0,0,0.6)',
        overflow: 'hidden',
        animation: 'fadeIn 0.3s ease',
      }}
      role="dialog"
      aria-label="Scientific Report Generator"
    >
      {/* Header */}
      <div style={{
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(0, 180, 216, 0.04)',
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xs)', fontWeight: 700, letterSpacing: '0.14em', color: 'var(--color-primary-400)' }}>
          📄 SCIENTIFIC REPORT GENERATOR
        </div>
        <button className="btn btn-ghost btn-icon" onClick={() => closePanel('report')} aria-label="Close">✕</button>
      </div>

      <div style={{ padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {/* Title */}
        <div>
          <label style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: 4, display: 'block', fontFamily: 'var(--font-display)', letterSpacing: '0.1em' }}>
            REPORT TITLE
          </label>
          <input
            id="report-title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            style={inputStyle}
            placeholder="AETHER Simulation Report"
          />
        </div>

        {/* Author */}
        <div>
          <label style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: 4, display: 'block', fontFamily: 'var(--font-display)', letterSpacing: '0.1em' }}>
            AUTHOR
          </label>
          <input
            id="report-author"
            value={author}
            onChange={e => setAuthor(e.target.value)}
            style={inputStyle}
            placeholder="Your name (optional)"
          />
        </div>

        {/* Notes */}
        <div>
          <label style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: 4, display: 'block', fontFamily: 'var(--font-display)', letterSpacing: '0.1em' }}>
            NOTES / OBSERVATIONS
          </label>
          <textarea
            id="report-notes"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            style={{ ...inputStyle, resize: 'vertical' }}
            placeholder="Add observation notes…"
          />
        </div>

        {/* Options */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>Include Equations Reference</span>
          <button
            onClick={() => setIncludeEquations(v => !v)}
            style={{
              width: 36, height: 18, borderRadius: 9,
              border: `1px solid ${includeEquations ? 'var(--color-primary-400)' : 'var(--glass-border)'}`,
              background: includeEquations ? 'rgba(0, 180, 216, 0.3)' : 'rgba(0,0,0,0.3)',
              cursor: 'pointer', position: 'relative', transition: 'all 0.2s ease',
            }}
          >
            <div style={{
              position: 'absolute', top: 2, left: includeEquations ? 18 : 2,
              width: 12, height: 12, borderRadius: '50%',
              background: includeEquations ? 'var(--color-primary-400)' : 'var(--text-muted)',
              boxShadow: includeEquations ? '0 0 6px rgba(0,180,216,0.8)' : 'none',
              transition: 'all 0.2s ease',
            }} />
          </button>
        </div>

        {/* Preview Info */}
        <div style={{
          background: 'rgba(0,180,216,0.04)',
          border: '1px solid rgba(0,180,216,0.12)',
          borderRadius: 'var(--radius-sm)',
          padding: 'var(--space-2) var(--space-3)',
          fontSize: '10px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
        }}>
          <div>BH: {params.blackHoleType} · {params.mass} M☉ {params.spin > 0 ? `· a=${params.spin}` : ''}</div>
          <div>Observer: {params.observerDistance} rₛ · z={isFinite(physics.redshift) ? physics.redshift.toFixed(4) : '∞'}</div>
          <div>Time Dilation: {physics.timeDilationFactor?.toFixed(6)}</div>
        </div>

        {/* Generate Button */}
        <button
          id="btn-generate-report"
          className="btn btn-primary"
          style={{
            width: '100%',
            justifyContent: 'center',
            padding: 'var(--space-3)',
            fontSize: 'var(--text-sm)',
            fontWeight: 700,
            letterSpacing: '0.08em',
            opacity: generating ? 0.6 : 1,
            position: 'relative',
            overflow: 'hidden',
          }}
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? (
            <>
              <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2, marginRight: 8 }} />
              Generating…
            </>
          ) : (
            '⬇ Generate PDF Report'
          )}
        </button>
      </div>

      {/* Footer */}
      <div style={{
        padding: 'var(--space-2) var(--space-4)',
        fontSize: '9px',
        color: 'var(--text-muted)',
        fontFamily: 'var(--font-mono)',
        background: 'rgba(0,0,0,0.3)',
        textAlign: 'center',
        borderTop: '1px solid var(--glass-border)',
      }}>
        PDF generated locally — no data leaves your browser
      </div>
    </div>
  );
}
