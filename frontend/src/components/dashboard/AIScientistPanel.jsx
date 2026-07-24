import React, { useEffect, useState } from 'react';
import { fetchAIScientistRecommendation } from '../../services/aiScientistAPI';

export default function AIScientistPanel({ context }) {
  const [open, setOpen] = useState(true);
  const [recommendation, setRecommendation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!context?.mass_solar) return;
    setLoading(true);
    setError(null);
    fetchAIScientistRecommendation(context)
      .then((data) => {
        setRecommendation(data.recommendation || 'The AI Scientist is thinking...');
      })
      .catch((err) => {
        setError('AI Scientist unavailable.');
        console.error('AI Scientist fetch failed', err);
      })
      .finally(() => setLoading(false));
  }, [context?.mass_solar, context?.spin, context?.observer_rs]);

  return (
    <section aria-label="AI Scientist" style={{ marginTop: 'var(--space-4)' }}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        style={{
          width: '100%',
          textAlign: 'left',
          padding: 'var(--space-3) var(--space-3)',
          background: 'rgba(2,8,24,0.92)',
          border: '1px solid rgba(0,180,216,0.18)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-2)',
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-sm)',
        }}
      >
        <span>AI Scientist</span>
        <span style={{ color: 'var(--text-muted)' }}>{open ? 'Collapse' : 'Expand'}</span>
      </button>

      {open && (
        <div style={{
          marginTop: 'var(--space-3)',
          padding: 'var(--space-3)',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(4, 12, 30, 0.92)',
          border: '1px solid rgba(0, 180, 216, 0.12)',
          boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Model-driven recommendation</span>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-accent-300)', fontFamily: 'var(--font-mono)' }}>
              {loading ? 'loading…' : 'ready'}
            </span>
          </div>
          <div style={{ minHeight: 72, fontSize: 'var(--text-sm)', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
            {loading && 'AI Scientist is composing a recommendation for your current state...'}
            {error && <span style={{ color: 'var(--color-danger)' }}>{error}</span>}
            {!loading && !error && recommendation && <span>{recommendation}</span>}
          </div>
        </div>
      )}
    </section>
  );
}
