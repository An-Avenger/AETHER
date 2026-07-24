// ═══════════════════════════════════════════════════════════════════
// AETHER — Analytics Dashboard Panel  (Milestone 3 — UPDATED)
// Pulls live GR data from FastAPI physics backend.
// Falls back to local Zustand values when backend is offline.
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useEffect, useRef } from 'react';
import {
  LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid,
  AreaChart, Area,
} from 'recharts';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';
import { usePhysicsBackend } from '../../hooks/usePhysicsBackend';
import { apiFetch } from '../../services/apiClient';
import AIScientistPanel from './AIScientistPanel';
import { useMemo } from 'react';


// ── FPS History Buffer ────────────────────────────────────────────
const MAX_HISTORY = 80;

function useHistory(value, maxLen = MAX_HISTORY) {
  const [history, setHistory] = useState([]);
  useEffect(() => {
    setHistory((prev) => {
      const next = [...prev, { v: value, t: Date.now() }];
      return next.length > maxLen ? next.slice(-maxLen) : next;
    });
  }, [value, maxLen]);
  return history;
}

// ── Metric Card ───────────────────────────────────────────────────
function MetricCard({ label, value, unit = '', color = 'var(--text-data)', icon, tooltip, fullWidth = false, live = false }) {
  return (
    <div
      className={`physics-card ${fullWidth ? 'full-width' : ''}`}
      data-tooltip={tooltip}
      style={{ animation: 'fadeIn 0.3s ease both', position: 'relative' }}
    >
      {live && (
        <span style={{
          position: 'absolute', top: 6, right: 6,
          width: 5, height: 5, borderRadius: '50%',
          background: 'var(--color-success)',
          boxShadow: '0 0 4px var(--color-success)',
          animation: 'pulse-glow 2s ease-in-out infinite',
        }} />
      )}
      <div className="data-label" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
        {icon && <span style={{ opacity: 0.6, fontSize: 11 }}>{icon}</span>}
        {label}
      </div>
      <div className="data-value" style={{ fontSize: 'var(--text-md)', color }}>
        {value}
        {unit && <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginLeft: 3 }}>{unit}</span>}
      </div>
    </div>
  );
}

// ── Performance Bar ───────────────────────────────────────────────
function PerfBar({ label, value, max = 100, unit = '%', color }) {
  const pct = Math.min(100, (value / max) * 100);
  const isDanger = pct > 80;
  return (
    <div className="perf-bar-wrap">
      <div className="perf-bar-label">
        <span className="data-label">{label}</span>
        <span className="data-value" style={{ fontSize: 'var(--text-sm)' }}>
          {typeof value === 'number' ? value.toFixed(1) : '—'} {unit}
        </span>
      </div>
      <div className="perf-bar-track">
        <div
          className={`perf-bar-fill ${isDanger ? 'danger' : ''}`}
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

// ── Chart Tooltip ─────────────────────────────────────────────────
function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(0,4,12,0.95)',
      border: '1px solid var(--glass-border)',
      borderRadius: 'var(--radius-sm)',
      padding: '4px 8px',
      fontSize: 'var(--text-xs)',
      fontFamily: 'var(--font-mono)',
      color: 'var(--text-data)',
    }}>
      {payload[0]?.value?.toFixed(1)}
    </div>
  );
}

// ── FPS Chart ─────────────────────────────────────────────────────
function FPSChart({ data }) {
  return (
    <div style={{ width: '100%', height: 52, marginTop: 'var(--space-2)' }}>
      <ResponsiveContainer width="100%" height={52}>
        <AreaChart data={data} margin={{ top: 2, right: 4, left: -30, bottom: 0 }}>
          <defs>
            <linearGradient id="fpsGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="var(--color-primary-400)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-primary-400)" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(0,180,216,0.06)" strokeDasharray="3 3" />
          <YAxis domain={[0, 120]} tick={{ fontSize: 8, fill: 'var(--text-muted)' }} />
          <Tooltip content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="v"
            stroke="var(--color-primary-400)"
            strokeWidth={1.5}
            fill="url(#fpsGrad)"
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Temp Profile Chart ────────────────────────────────────────────
function TempChart({ data }) {
  if (!data || data.length === 0) return null;
  const chartData = data.r_rs.map((r, i) => ({ r, T: data.temp_K[i] / 1e6 }));
  return (
    <div style={{ width: '100%', height: 60, marginTop: 'var(--space-2)' }}>
      <ResponsiveContainer width="100%" height={60}>
        <AreaChart data={chartData} margin={{ top: 2, right: 4, left: -30, bottom: 0 }}>
          <defs>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%"   stopColor="#ff3b10" stopOpacity={0.8} />
              <stop offset="50%"  stopColor="#ff9500" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#0096ff" stopOpacity={0.2} />
            </linearGradient>
          </defs>
          <YAxis tick={{ fontSize: 7, fill: 'var(--text-muted)' }} />
          <Tooltip content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="T"
            stroke="#ff7840"
            strokeWidth={1.5}
            fill="url(#tempGrad)"
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Gemini Insight Widget ─────────────────────────────────────────
function GeminiInsight({ context, isLive }) {
  const [insight, setInsight]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [aiMode, setAiMode]       = useState(null);
  const [revealed, setRevealed]   = useState(false);
  const prevMass                  = useRef(null);

  // Fetch insight when mass changes (or on mount)
  useEffect(() => {
    if (!context?.mass_solar) return;
    if (prevMass.current === context.mass_solar && insight) return;
    prevMass.current = context.mass_solar;

    setLoading(true);
    setRevealed(false);
    apiFetch('/api/ai/insight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context }),
    })
      .then(d => {
        setInsight(d.insight || '');
        setAiMode(d.mode);
        setTimeout(() => setRevealed(true), 100);
      })
      .catch(() => setInsight(''))
      .finally(() => setLoading(false));
  }, [context?.mass_solar]);

  if (!insight && !loading) return null;

  return (
    <div style={{
      margin: 'var(--space-3) 0',
      padding: 'var(--space-3)',
      background: 'linear-gradient(135deg, rgba(255,180,0,0.06), rgba(255,80,0,0.04))',
      border: '1px solid rgba(255,180,0,0.2)',
      borderLeft: '3px solid rgba(255,180,0,0.6)',
      borderRadius: 'var(--radius-sm)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Glow effect */}
      <div style={{
        position: 'absolute', top: 0, right: 0, width: 60, height: 60,
        background: 'radial-gradient(circle, rgba(255,180,0,0.12) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <span style={{ fontSize: 13 }}>✨</span>
        <span style={{
          fontSize: 'var(--text-xs)', fontWeight: 700,
          color: 'rgba(255,180,0,0.9)', textTransform: 'uppercase',
          letterSpacing: '0.08em', fontFamily: 'var(--font-mono)',
        }}>Gemini Insight</span>
        {aiMode && (
          <span style={{
            marginLeft: 'auto', fontSize: 9,
            color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
          }}>{aiMode === 'gemini' ? '🟢 live' : '⚪ kb'}</span>
        )}
      </div>

      {loading ? (
        <div style={{ display: 'flex', gap: 4, alignItems: 'center', height: 20 }}>
          {[0,1,2].map(i => (
            <div key={i} style={{
              width: 5, height: 5, borderRadius: '50%',
              background: 'rgba(255,180,0,0.5)',
              animation: `pulse-glow 1s ease-in-out ${i*0.2}s infinite`,
            }} />
          ))}
        </div>
      ) : (
        <p style={{
          fontSize: 'var(--text-xs)', color: 'var(--text-secondary)',
          lineHeight: 1.6, margin: 0,
          opacity: revealed ? 1 : 0,
          transform: revealed ? 'translateY(0)' : 'translateY(4px)',
          transition: 'opacity 0.5s ease, transform 0.5s ease',
        }}>
          {insight}
        </p>
      )}
    </div>
  );
}

// ── Scientific Notation ───────────────────────────────────────────
function sci(v, decimals = 3) {
  if (v === null || v === undefined || !isFinite(v)) return '∞';
  if (v === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(v)));
  if (Math.abs(exp) < 4) return v.toFixed(decimals);
  const m = v / Math.pow(10, exp);
  const superMap = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻' };
  const sup = String(exp).split('').map(c => superMap[c] || c).join('');
  return `${m.toFixed(2)}×10${sup}`;
}

function fmt(v, d = 4) {
  if (!isFinite(v)) return '∞';
  return v?.toFixed(d) ?? '—';
}

// ── Main Dashboard ────────────────────────────────────────────────
export default function Dashboard() {
  const { physics, performance, runtime, params } = useSimulationStore();
  const { hud }  = useUIStore();
  const { backendData, backendOnline, loading } = usePhysicsBackend();

  const fpsHistory = useHistory(performance.fps);
  const [simElapsed, setSimElapsed] = useState('0.0 s');
  const [missionPlanning, setMissionPlanning] = useState(null);
  const [missionLoading, setMissionLoading] = useState(false);
  const [diskData, setDiskData]     = useState(null);

  useEffect(() => {
    const s = runtime.simulationTime;
    if (s < 60) setSimElapsed(`${s.toFixed(1)} s`);
    else if (s < 3600) setSimElapsed(`${(s / 60).toFixed(2)} min`);
    else setSimElapsed(`${(s / 3600).toFixed(3)} hr`);
  }, [runtime.simulationTime]);

  // Merge backend + local data — prefer backend
  const bd = backendData;
  const isLive = backendOnline && !!bd;

  const rs_km    = isLive ? bd.metric.schwarzschild_radius_km   : physics.schwarzschildRadiusKm;
  const rph_km   = isLive ? bd.metric.photon_sphere_m / 1e3     : physics.photonSphereRadius / 1e3;
  const isco_km  = isLive ? bd.metric.isco_km                   : physics.iscoRadius / 1e3;
  const tdil     = isLive ? bd.observer.time_dilation            : physics.timeDilationFactor;
  const redshift = isLive ? bd.observer.redshift_z               : physics.redshift;
  const vesc     = isLive ? bd.observer.escape_velocity_c * 100  : physics.escapeVelocityFractionC * 100;
  const deflect  = isLive ? bd.observer.lensing_angle_arcsec / 3600 : physics.deflectionAngleDeg;
  const hawkingT = isLive ? bd.metric.hawking_temperature_K       : null;
  const T_nK     = hawkingT ? (hawkingT * 1e9) : null;

  // Kerr extras
  const isKerr   = params.blackHoleType === 'kerr';
  const kerrData  = isLive ? bd.kerr : null;

  // Gemini insight context
  const insightContext = {
    mass_solar:    params.mass,
    spin:          params.spin || 0,
    bh_type:       params.blackHoleType,
    observer_rs:   params.observerDistance || 50,
    rs_km:         isLive ? bd.metric.schwarzschild_radius_km : physics.schwarzschildRadiusKm,
    time_dilation: tdil,
    redshift_z:    redshift,
  };

  useEffect(() => {
    if (!backendOnline) return;
    setMissionLoading(true);
    apiFetch('/api/physics/signal-delay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mass_solar: params.mass,
        distance_rs: params.observerDistance,
        signal_velocity_c: 0.9999,
      }),
    })
      .then((data) => setMissionPlanning(data))
      .catch(() => setMissionPlanning(null))
      .finally(() => setMissionLoading(false));
  }, [backendOnline, params.mass, params.observerDistance]);

  const missionSummary = useMemo(() => {
    if (!missionPlanning) return null;
    const delayMs = missionPlanning.warning_margin_ms || 0;
    const recommendation = missionPlanning.recommendation || '';
    return {
      delayMs,
      recommendation,
      label: delayMs > 200 ? 'Critical relay buffer' : delayMs > 50 ? 'High-priority buffer' : 'Stable relay timing',
    };
  }, [missionPlanning]);

  return (
    <aside
      className="dashboard panel animate-slide-in-right"
      role="complementary"
      aria-label="Analytics Dashboard"
    >
      {/* Header */}
      <div className="dashboard-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="section-label" style={{ marginBottom: 0 }}>Analytics</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span className={`status-dot ${backendOnline ? 'active' : ''}`} />
            <span style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: backendOnline ? 'var(--color-success)' : 'var(--text-muted)' }}>
              {backendOnline ? 'LIVE' : 'LOCAL'}
            </span>
          </div>
        </div>
      </div>

      <div className="dashboard-content">

        {/* ── Performance ── */}
        <section aria-label="Performance Metrics">
          <div className="section-label" style={{ marginBottom: 'var(--space-3)' }}>Performance</div>

          <div className="glass-card" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="data-label">Frame Rate</span>
              <span style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 700,
                color: performance.fps >= 50 ? 'var(--color-success)' : performance.fps >= 30 ? 'var(--color-warning)' : 'var(--color-danger)',
                textShadow: '0 0 10px currentColor',
                letterSpacing: '0.04em',
              }}>
                {performance.fps > 0 ? performance.fps : '—'}
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 400, color: 'var(--text-muted)', marginLeft: 4 }}>FPS</span>
              </span>
            </div>
            <FPSChart data={fpsHistory} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <PerfBar label="GPU Memory"   value={performance.gpuMemoryMB} max={512}  unit="MB"
              color="linear-gradient(90deg, var(--color-primary-500), var(--color-purple-300))" />
            <PerfBar label="Frame Time"   value={performance.frameTime}   max={33.3} unit="ms"
              color="linear-gradient(90deg, var(--color-primary-500), var(--color-accent-300))" />
            <PerfBar label="Physics"      value={performance.physicsUpdateMs} max={16} unit="ms"
              color="linear-gradient(90deg, var(--color-gold-500), var(--color-gold-300))" />
          </div>
        </section>

        <div className="divider" />

        {/* ── General Relativity ── */}
        <section aria-label="General Relativity Metrics">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
            <div className="section-label" style={{ marginBottom: 0 }}>General Relativity</div>
            {loading && <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>computing…</span>}
          </div>

          <div className="metrics-grid">
            <MetricCard label="Schwarzschild r_s" value={sci(rs_km, 2)} unit="km"
              color="var(--color-primary-300)" tooltip="r_s = 2GM/c²" fullWidth live={isLive} />
            <MetricCard label="Photon Sphere"  value={sci(rph_km, 2)}  unit="km"
              color="var(--color-gold-300)"    tooltip="r_ph = 1.5 r_s" live={isLive} />
            <MetricCard label="ISCO Radius"    value={sci(isco_km, 2)} unit="km"
              color="var(--color-accent-300)"  tooltip="Innermost stable circular orbit" live={isLive} />
            <MetricCard label="Escape Velocity" value={vesc?.toFixed(2)} unit="% c"
              color="var(--color-purple-300)" tooltip="v_esc = √(2GM/r)" live={isLive} />
            <MetricCard label="Time Dilation"  value={fmt(tdil, 6)}
              color="var(--color-primary-200)" tooltip="Δt'/Δt = √(1−r_s/r)" live={isLive} />
            <MetricCard label="Redshift z"     value={isFinite(redshift) ? fmt(redshift, 5) : '∞'}
              color="var(--color-accent-200)"  tooltip="z = 1/√(1−r_s/r) − 1" live={isLive} />
            <MetricCard label="Light Deflection" value={fmt(deflect, 4)} unit="°"
              color="var(--color-gold-300)"    tooltip="α = 4GM/(bc²)" fullWidth live={isLive} />
          </div>
        </section>

        {/* ── Gemini AI Insight ── */}
        <GeminiInsight context={insightContext} isLive={isLive} />

        {/* ── AI Scientist ── */}
        <AIScientistPanel context={insightContext} />

        {/* ── Mission Planning ── */}
        {isLive && missionSummary && (
          <>
            <div className="divider" />
            <section aria-label="Mission Planning">
              <div className="section-label" style={{ marginBottom: 'var(--space-3)' }}>Mission Planning</div>
              <div className="glass-card" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="data-label">Relativistic comms buffer</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', color: 'var(--color-gold-300)' }}>
                    {missionSummary.delayMs.toFixed(1)} ms
                  </span>
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 8 }}>
                  {missionSummary.label}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-data)', lineHeight: 1.6 }}>
                  {missionSummary.recommendation}
                </div>
                {missionLoading && <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>optimizing relay timing…</div>}
              </div>
            </section>
          </>
        )}

        {/* ── Hawking Radiation ── */}
        {isLive && hawkingT !== null && (
          <>
            <div className="divider" />
            <section aria-label="Hawking Radiation">
              <div className="section-label" style={{ marginBottom: 'var(--space-3)' }}>Hawking Radiation</div>
              <div className="metrics-grid">
                <MetricCard label="Temperature"  value={sci(T_nK, 3)} unit="nK"
                  color="var(--color-accent-300)" tooltip="T_H = ℏc³/(8πGMk_B)" live />
                <MetricCard label="Luminosity"   value={sci(bd.metric.hawking_luminosity_W, 2)} unit="W"
                  color="var(--color-gold-300)"   tooltip="Quantum radiation power" live />
              </div>
            </section>
          </>
        )}

        {/* ── Kerr Parameters ── */}
        {isLive && isKerr && kerrData && (
          <>
            <div className="divider" />
            <section aria-label="Kerr Spacetime">
              <div className="section-label" style={{ marginBottom: 'var(--space-3)' }}>Kerr Spacetime</div>
              <div className="metrics-grid">
                <MetricCard label="ISCO (prograde)"   value={sci(kerrData.isco_prograde_rs, 3)} unit="r_s"
                  color="var(--color-gold-300)" live />
                <MetricCard label="ISCO (retrograde)" value={sci(kerrData.isco_retrograde_rs, 3)} unit="r_s"
                  color="var(--color-purple-300)" live />
                <MetricCard label="Ergosphere"         value={sci(kerrData.ergosphere_equatorial_rs, 3)} unit="r_s"
                  color="var(--color-accent-300)" live />
                <MetricCard label="Penrose η_max"      value={(kerrData.penrose_max_efficiency * 100).toFixed(1)} unit="%"
                  color="var(--color-gold-300)" tooltip="Max Penrose process energy extraction" live />
                <MetricCard label="Frame Drag Ω"       value={sci(kerrData.frame_drag_eq_rad_s, 2)} unit="rad/s"
                  color="var(--color-primary-300)" fullWidth live />
              </div>
            </section>
          </>
        )}

        <div className="divider" />

        {/* ── Simulation State ── */}
        <section aria-label="Simulation State">
          <div className="section-label" style={{ marginBottom: 'var(--space-3)' }}>Simulation</div>
          <div className="metrics-grid">
            <MetricCard label="Elapsed Time" value={simElapsed} fullWidth color="var(--text-data)" />
            <MetricCard label="Draw Calls"   value={performance.drawCalls || '—'} tooltip="WebGL draw calls/frame" />
            <MetricCard label="Quality"      value={params.renderQuality.toUpperCase()}
              color={params.renderQuality === 'ultra' ? 'var(--color-gold-300)' : 'var(--text-data)'} />
          </div>
        </section>

        <div className="divider" />

        {/* ── System Info ── */}
        <section aria-label="System Info">
          <div className="section-label" style={{ marginBottom: 'var(--space-3)' }}>System</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {[
              { label: 'Renderer',   value: 'WebGL 2.0' },
              { label: 'Engine',     value: 'Three.js r185' },
              { label: 'Physics',    value: backendOnline ? 'FastAPI + GR (LIVE)' : 'Local Approx.' },
              { label: 'BH Metric',  value: params.blackHoleType === 'kerr' ? 'Kerr (Boyer-Lindquist)' : 'Schwarzschild' },
              { label: 'AI Mode',    value: params.aiAssistanceMode.toUpperCase() },
            ].map((row) => (
              <div key={row.label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: 'var(--space-2) var(--space-3)',
                background: 'rgba(0,0,0,0.3)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--glass-border)',
              }}>
                <span className="data-label">{row.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </section>

      </div>
    </aside>
  );
}
