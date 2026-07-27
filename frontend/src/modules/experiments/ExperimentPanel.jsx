// ═══════════════════════════════════════════════════════════════════
// AETHER — Experiment Lab Panel
// Save, load, compare, export/import simulation snapshots
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useCallback, useMemo, useRef } from 'react';
import useUIStore from '../../store/uiStore';
import useSimulationStore from '../../store/simulationStore';
import {
  getSavedExperiments,
  saveExperiment,
  deleteExperiment,
  compareExperiments,
  exportExperimentsJSON,
  importExperimentsJSON,
  clearAllExperiments,
} from './experimentStore';

export default function ExperimentPanel() {
  const { panels, closePanel } = useUIStore();
  const notify = useUIStore(s => s.notify);
  const { params, physics, loadPreset } = useSimulationStore();

  const [experiments, setExperiments] = useState(() => getSavedExperiments());
  const [saveName, setSaveName] = useState('');
  const [compareIds, setCompareIds] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const fileInputRef = useRef(null);

  const refresh = useCallback(() => setExperiments(getSavedExperiments()), []);

  const handleSave = useCallback(() => {
    const exp = saveExperiment(saveName, params, physics);
    setSaveName('');
    refresh();
    notify('success', `Experiment saved: ${exp.name}`, 4000);
  }, [saveName, params, physics, notify, refresh]);

  const handleLoad = useCallback((exp) => {
    loadPreset(exp.params);
    notify('info', `Loaded: ${exp.name}`, 3000);
  }, [loadPreset, notify]);

  const handleDelete = useCallback((id) => {
    deleteExperiment(id);
    refresh();
    setCompareIds(prev => prev.filter(cid => cid !== id));
    notify('info', 'Experiment deleted', 2000);
  }, [notify, refresh]);

  const handleClearAll = useCallback(() => {
    clearAllExperiments();
    refresh();
    setCompareIds([]);
    notify('warning', 'All experiments cleared', 3000);
  }, [notify, refresh]);

  const handleExport = useCallback(() => {
    exportExperimentsJSON();
    notify('success', 'Experiments exported as JSON', 3000);
  }, [notify]);

  const handleImport = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const count = await importExperimentsJSON(file);
      refresh();
      notify('success', `Imported ${count} experiment(s)`, 4000);
    } catch (err) {
      notify('error', `Import failed: ${err.message}`, 5000);
    }
    e.target.value = '';
  }, [notify, refresh]);

  const toggleCompare = useCallback((id) => {
    setCompareIds(prev => {
      if (prev.includes(id)) return prev.filter(cid => cid !== id);
      if (prev.length >= 2) return [prev[1], id]; // keep last 2
      return [...prev, id];
    });
  }, []);

  const comparison = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const e1 = experiments.find(e => e.id === compareIds[0]);
    const e2 = experiments.find(e => e.id === compareIds[1]);
    if (!e1 || !e2) return null;
    return { e1, e2, diffs: compareExperiments(e1, e2) };
  }, [compareIds, experiments]);

  if (!panels.experiments) return null;

  const inputStyle = {
    flex: 1,
    padding: 'var(--space-2) var(--space-3)',
    background: 'rgba(0,4,12,0.8)',
    border: '1px solid var(--glass-border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 'var(--text-xs)',
    outline: 'none',
  };

  return (
    <div
      id="experiment-panel"
      style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 200,
        width: 500,
        maxHeight: '80vh',
        background: 'rgba(3, 3, 18, 0.98)',
        border: '1px solid rgba(255, 180, 0, 0.25)',
        borderRadius: 'var(--radius-lg)',
        backdropFilter: 'blur(24px)',
        boxShadow: '0 0 60px rgba(255, 180, 0, 0.08), 0 20px 40px rgba(0,0,0,0.6)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        animation: 'fadeIn 0.3s ease',
      }}
      role="dialog"
      aria-label="Experiment Lab"
    >
      {/* Header */}
      <div style={{
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(255, 180, 0, 0.03)',
        flexShrink: 0,
      }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xs)', fontWeight: 700, letterSpacing: '0.14em', color: 'var(--color-gold-300)' }}>
          🧪 EXPERIMENT LAB
        </div>
        <button className="btn btn-ghost btn-icon" onClick={() => closePanel('experiments')} aria-label="Close">✕</button>
      </div>

      <div style={{ padding: 'var(--space-4)', overflowY: 'auto', flex: 1 }}>
        {/* Save current */}
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          <input
            value={saveName}
            onChange={e => setSaveName(e.target.value)}
            placeholder="Experiment name…"
            style={inputStyle}
            onKeyDown={e => e.key === 'Enter' && handleSave()}
          />
          <button
            className="btn btn-primary"
            onClick={handleSave}
            style={{ fontSize: 'var(--text-xs)', whiteSpace: 'nowrap' }}
          >
            💾 Save
          </button>
        </div>

        {/* Toolbar */}
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)', flexWrap: 'wrap' }}>
          <button className="btn btn-ghost" onClick={handleExport} style={{ fontSize: '10px' }}>📥 Export JSON</button>
          <button className="btn btn-ghost" onClick={() => fileInputRef.current?.click()} style={{ fontSize: '10px' }}>📤 Import JSON</button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
          <button
            className="btn btn-ghost"
            onClick={() => setShowCompare(v => !v)}
            style={{ fontSize: '10px', color: showCompare ? '#ffb400' : undefined }}
          >
            ⚖ Compare {showCompare ? 'ON' : 'OFF'}
          </button>
          {experiments.length > 0 && (
            <button className="btn btn-ghost" onClick={handleClearAll} style={{ fontSize: '10px', color: 'var(--color-danger)', marginLeft: 'auto' }}>🗑 Clear All</button>
          )}
        </div>

        {/* Experiment list */}
        {experiments.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: 'var(--space-6)',
            color: 'var(--text-muted)',
            fontSize: 'var(--text-xs)',
          }}>
            No saved experiments yet. Adjust simulation parameters and click Save.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {experiments.map(exp => {
              const isSelected = compareIds.includes(exp.id);
              return (
                <div
                  key={exp.id}
                  style={{
                    background: isSelected ? 'rgba(255, 180, 0, 0.06)' : 'rgba(0,4,12,0.4)',
                    border: `1px solid ${isSelected ? 'rgba(255, 180, 0, 0.3)' : 'var(--glass-border)'}`,
                    borderRadius: 'var(--radius-sm)',
                    padding: 'var(--space-2) var(--space-3)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.06em' }}>
                        {exp.name}
                      </div>
                      <div style={{ fontSize: '9px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 2 }}>
                        {exp.params.blackHoleType} · {exp.params.mass} M☉ · {new Date(exp.timestamp).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                      {showCompare && (
                        <button
                          className="btn btn-ghost btn-icon"
                          onClick={() => toggleCompare(exp.id)}
                          style={{ fontSize: '10px', color: isSelected ? '#ffb400' : 'var(--text-muted)' }}
                          title="Select for comparison"
                        >
                          ⚖
                        </button>
                      )}
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleLoad(exp)}
                        style={{ fontSize: '10px' }}
                        title="Load this experiment"
                      >
                        ▶
                      </button>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleDelete(exp.id)}
                        style={{ fontSize: '10px', color: 'var(--color-danger)' }}
                        title="Delete"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Comparison table */}
        {showCompare && comparison && (
          <div style={{ marginTop: 'var(--space-4)' }}>
            <div style={{
              fontSize: '10px',
              color: '#ffb400',
              fontFamily: 'var(--font-display)',
              letterSpacing: '0.1em',
              marginBottom: 'var(--space-2)',
              fontWeight: 700,
            }}>
              COMPARISON: {comparison.e1.name} vs {comparison.e2.name}
            </div>
            <div style={{
              background: 'rgba(0,4,12,0.6)',
              border: '1px solid rgba(255,180,0,0.15)',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', fontFamily: 'var(--font-mono)' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,180,0,0.05)' }}>
                    <th style={{ padding: '6px 10px', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 500 }}>Metric</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--color-primary-400)', fontWeight: 500 }}>A</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right', color: '#b44dff', fontWeight: 500 }}>B</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right', color: 'var(--text-muted)', fontWeight: 500 }}>Δ</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.diffs.map(({ key, label, v1, v2, diff, unit }) => (
                    <tr key={key} style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '4px 10px', color: 'var(--text-secondary)' }}>{label}</td>
                      <td style={{ padding: '4px 10px', textAlign: 'right', color: 'var(--text-primary)' }}>
                        {typeof v1 === 'number' ? (Math.abs(v1) > 1e6 ? v1.toExponential(2) : v1.toFixed?.(4) ?? v1) : v1} {unit}
                      </td>
                      <td style={{ padding: '4px 10px', textAlign: 'right', color: 'var(--text-primary)' }}>
                        {typeof v2 === 'number' ? (Math.abs(v2) > 1e6 ? v2.toExponential(2) : v2.toFixed?.(4) ?? v2) : v2} {unit}
                      </td>
                      <td style={{
                        padding: '4px 10px',
                        textAlign: 'right',
                        color: diff === null ? 'var(--text-muted)' : diff > 0 ? 'var(--color-success)' : diff < 0 ? 'var(--color-danger)' : 'var(--text-muted)',
                      }}>
                        {diff === null ? '—' : (diff > 0 ? '+' : '') + (Math.abs(diff) > 1e6 ? diff.toExponential(2) : diff.toFixed(4))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
        flexShrink: 0,
      }}>
        {experiments.length} experiment{experiments.length !== 1 ? 's' : ''} saved · Stored in localStorage
      </div>
    </div>
  );
}
