// ═══════════════════════════════════════════════════════════════════
// AETHER — Sidebar / Control Panel Component
// Interactive parameter controls with live physics feedback
// ═══════════════════════════════════════════════════════════════════

import React, { useState, useCallback } from 'react';
import useSimulationStore from '../../store/simulationStore';
import useUIStore from '../../store/uiStore';
import { BH_PRESETS, presetToParams } from '../../modules/astronomy/presets';

// ── Inline Icons ─────────────────────────────────────────────────
const IconBH     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.6"/><path d="M3 12h2M19 12h2M12 3v2M12 19v2" strokeLinecap="round"/></svg>;
const IconDisk   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><ellipse cx="12" cy="12" rx="10" ry="3"/><ellipse cx="12" cy="12" rx="6" ry="2" opacity="0.5"/></svg>;
const IconCamera = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><path d="M16 3l-4 4-4-4"/></svg>;
const IconRender = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>;
const IconAI     = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><path d="M12 2a4 4 0 0 1 4 4v2h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2V6a4 4 0 0 1 4-4z"/><circle cx="12" cy="13" r="2" fill="currentColor" opacity="0.5"/></svg>;
const IconReset  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>;
const IconStar   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="13" height="13"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;

// ── Real Observatory Preset Selector ─────────────────────────────
const CATEGORY_COLORS = {
  supermassive: 'rgba(180, 77, 255, 0.15)',
  stellar:      'rgba(0, 180, 216, 0.10)',
  intermediate: 'rgba(255, 150, 0, 0.10)',
};
const CATEGORY_BORDER = {
  supermassive: 'rgba(180, 77, 255, 0.4)',
  stellar:      'rgba(0, 180, 216, 0.35)',
  intermediate: 'rgba(255, 150, 0, 0.35)',
};

function PresetSelector() {
  const { loadPreset, params } = useSimulationStore();
  const { notify } = useUIStore();
  const [open, setOpen] = useState(false);

  const handleLoad = useCallback((preset) => {
    loadPreset(presetToParams(preset));
    notify('success', `Loaded: ${preset.name} — ${(preset.massSolar).toExponential(2)} M☉`, 5000);
    setOpen(false);
  }, [loadPreset, notify]);

  return (
    <div style={{ marginTop: 'var(--space-3)' }}>
      <button
        id="btn-observatory-presets"
        className="btn btn-ghost"
        style={{ width: '100%', justifyContent: 'center', gap: 6, fontSize: 'var(--text-xs)' }}
        onClick={() => setOpen(v => !v)}
      >
        <IconStar />
        {open ? 'Hide Observatory' : '🔭 Real Observatory'}
      </button>
      {open && (
        <div style={{
          marginTop: 'var(--space-2)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-1)',
          maxHeight: 220,
          overflowY: 'auto',
        }}>
          {BH_PRESETS.map(preset => (
            <button
              key={preset.id}
              id={`preset-${preset.id}`}
              onClick={() => handleLoad(preset)}
              style={{
                background: params._presetId === preset.id ? CATEGORY_COLORS[preset.category] : 'transparent',
                border: `1px solid ${params._presetId === preset.id ? CATEGORY_BORDER[preset.category] : 'var(--glass-border)'}`,
                borderRadius: 'var(--radius-sm)',
                padding: 'var(--space-2) var(--space-3)',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.08em' }}>
                  {preset.shortName}
                </span>
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                  {preset.massSolar >= 1e9 ? `${(preset.massSolar / 1e9).toFixed(1)}B` : preset.massSolar >= 1e6 ? `${(preset.massSolar / 1e6).toFixed(1)}M` : `${preset.massSolar.toFixed(1)}`} M☉
                </span>
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {preset.constellation}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Sidebar Sections ──────────────────────────────────────────────
const SECTIONS = [
  { id: 'blackhole', label: 'Black Hole',     icon: <IconBH /> },
  { id: 'disk',      label: 'Accretion Disk', icon: <IconDisk /> },
  { id: 'camera',    label: 'Camera',         icon: <IconCamera /> },
  { id: 'render',    label: 'Rendering',      icon: <IconRender /> },
  { id: 'ai',        label: 'AI Assistant',   icon: <IconAI /> },
];

// ── Slider Control ────────────────────────────────────────────────
function SliderControl({
  id,
  label,
  value,
  min,
  max,
  step = 0.01,
  unit = '',
  displayFn,
  onChange,
  accent = false,
  tooltip,
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const display = displayFn ? displayFn(value) : `${value}${unit}`;

  return (
    <div className="control-slider-wrap" data-tooltip={tooltip}>
      <div className="control-row">
        <label htmlFor={id} className="control-label">{label}</label>
        <span className="control-value">{display}</span>
      </div>
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          type="range"
          className={accent ? 'accent' : ''}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          style={{
            background: `linear-gradient(to right,
              ${accent ? 'var(--color-accent-400)' : 'var(--color-primary-400)'} 0%,
              ${accent ? 'var(--color-accent-400)' : 'var(--color-primary-400)'} ${pct}%,
              var(--color-primary-900) ${pct}%,
              var(--color-primary-900) 100%
            )`,
          }}
        />
      </div>
    </div>
  );
}

// ── Toggle Control ────────────────────────────────────────────────
function ToggleControl({ id, label, value, onChange }) {
  return (
    <div className="control-row">
      <label htmlFor={id} className="control-label">{label}</label>
      <button
        id={id}
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        style={{
          width: 36,
          height: 18,
          borderRadius: 9,
          border: '1px solid',
          borderColor: value ? 'var(--color-primary-400)' : 'var(--glass-border)',
          background: value ? 'rgba(0, 180, 216, 0.3)' : 'rgba(0, 0, 0, 0.3)',
          cursor: 'pointer',
          position: 'relative',
          transition: 'all var(--transition-base)',
          flexShrink: 0,
        }}
      >
        <div style={{
          position: 'absolute',
          top: 2,
          left: value ? 18 : 2,
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: value ? 'var(--color-primary-400)' : 'var(--text-muted)',
          boxShadow: value ? '0 0 6px rgba(0, 180, 216, 0.8)' : 'none',
          transition: 'all var(--transition-base)',
        }} />
      </button>
    </div>
  );
}

// ── Section Tab Bar ───────────────────────────────────────────────
function SectionTabs({ active, onChange }) {
  return (
    <div style={{
      display: 'flex',
      borderBottom: '1px solid var(--glass-border)',
      marginBottom: 'var(--space-1)',
      overflowX: 'auto',
    }}>
      {SECTIONS.map((s) => (
        <button
          key={s.id}
          id={`sidebar-tab-${s.id}`}
          onClick={() => onChange(s.id)}
          style={{
            flex: '0 0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '3px',
            padding: 'var(--space-2) var(--space-3)',
            fontSize: 'var(--text-xs)',
            fontFamily: 'var(--font-ui)',
            fontWeight: 500,
            color: active === s.id ? 'var(--text-accent)' : 'var(--text-muted)',
            background: 'transparent',
            border: 'none',
            borderBottom: `2px solid ${active === s.id ? 'var(--color-primary-400)' : 'transparent'}`,
            cursor: 'pointer',
            transition: 'all var(--transition-fast)',
            whiteSpace: 'nowrap',
          }}
          aria-selected={active === s.id}
        >
          {s.icon}
          <span style={{ fontSize: '10px', letterSpacing: '0.06em' }}>{s.label}</span>
        </button>
      ))}
    </div>
  );
}

// ── Black Hole Section ────────────────────────────────────────────
function BlackHoleSection() {
  const { params, setParam } = useSimulationStore();
  const { togglePanel, features } = useUIStore();

  return (
    <div className="control-group">
      <div className="section-label">Black Hole Type</div>
      <div className="bh-type-selector">
        {[
          { id: 'schwarzschild', name: 'Schwarzschild', desc: 'Non-rotating' },
          { id: 'kerr',          name: 'Kerr',          desc: 'Rotating' },
        ].map((t) => (
          <button
            key={t.id}
            id={`bh-type-${t.id}`}
            className={`bh-type-btn ${params.blackHoleType === t.id ? 'active' : ''}`}
            onClick={() => setParam('blackHoleType', t.id)}
          >
            <div className="bh-type-name">{t.name}</div>
            <div className="bh-type-desc">{t.desc}</div>
          </button>
        ))}
      </div>

      <div style={{ height: 8 }} />

      <ToggleControl
        id="toggle-hawking"
        label="Hawking Radiation"
        checked={features?.hawking || false}
        onChange={() => useUIStore.setState(state => ({ features: { ...state.features, hawking: !state.features.hawking } }))}
      />

      <div style={{ height: 8 }} />

      <SliderControl
        id="slider-mass"
        label="Mass"
        value={params.mass}
        min={0.5}
        max={100}
        step={0.5}
        displayFn={(v) => `${v.toFixed(1)} M☉`}
        onChange={(v) => setParam('mass', v)}
        tooltip="Black hole mass in solar masses"
      />

      {params.blackHoleType === 'kerr' && (
        <SliderControl
          id="slider-spin"
          label="Spin (a/M)"
          value={params.spin}
          min={0}
          max={0.998}
          step={0.001}
          displayFn={(v) => v.toFixed(3)}
          onChange={(v) => setParam('spin', v)}
          accent
          tooltip="Dimensionless spin parameter (0 = non-rotating, 0.998 = maximally rotating)"
        />
      )}

      <SliderControl
        id="slider-observer-dist"
        label="Observer Distance"
        value={params.observerDistance}
        min={1.5}
        max={500}
        step={0.5}
        displayFn={(v) => `${v.toFixed(0)} rₛ`}
        onChange={(v) => setParam('observerDistance', v)}
        tooltip="Observer distance in Schwarzschild radii"
      />

      <SliderControl
        id="slider-inclination"
        label="Inclination"
        value={params.observerAngle}
        min={0}
        max={90}
        step={1}
        displayFn={(v) => `${v.toFixed(0)}°`}
        onChange={(v) => setParam('observerAngle', v)}
        tooltip="Observer inclination angle from pole"
      />

      <SliderControl
        id="slider-fov"
        label="Field of View"
        value={params.fieldOfView}
        min={20}
        max={120}
        step={1}
        displayFn={(v) => `${v.toFixed(0)}°`}
        onChange={(v) => setParam('fieldOfView', v)}
        tooltip="Camera field of view"
      />
      <button
        id="btn-reverse-physics"
        className="btn btn-outline"
        style={{ width: '100%', justifyContent: 'center', marginTop: 'var(--space-2)', fontSize: 'var(--text-xs)' }}
        onClick={() => togglePanel('reversePhysics')}
      >
        ⚙ Reverse Physics Engine
      </button>

      <button
        id="btn-binary-mode"
        className="btn btn-outline"
        style={{ width: '100%', justifyContent: 'center', marginTop: 'var(--space-2)', fontSize: 'var(--text-xs)', borderColor: 'rgba(180,77,255,0.4)', color: '#b44dff' }}
        onClick={() => {
          useUIStore.setState(s => ({ features: { ...s.features, binary: !s.features.binary } }));
          if (!features.binary) togglePanel('binary');
        }}
      >
        ⚛ Binary Black Hole Mode
      </button>

      <PresetSelector />
    </div>
  );
}

// ── Accretion Disk Section ────────────────────────────────────────
function AccretionDiskSection() {
  const { params, setParam } = useSimulationStore();

  const tempDisplay = (v) => {
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)} GK`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(1)} MK`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(0)} kK`;
    return `${v.toFixed(0)} K`;
  };

  return (
    <div className="control-group">
      <ToggleControl
        id="toggle-disk"
        label="Enable Accretion Disk"
        value={params.diskEnabled}
        onChange={(v) => setParam('diskEnabled', v)}
      />

      {params.diskEnabled && (
        <>
          <SliderControl
            id="slider-disk-density"
            label="Density"
            value={params.diskDensity}
            min={0}
            max={1}
            step={0.01}
            displayFn={(v) => `${(v * 100).toFixed(0)}%`}
            onChange={(v) => setParam('diskDensity', v)}
            accent
          />
          <SliderControl
            id="slider-disk-temp"
            label="Temperature"
            value={params.diskTemperatureK}
            min={1e5}
            max={1e8}
            step={1e5}
            displayFn={tempDisplay}
            onChange={(v) => setParam('diskTemperatureK', v)}
            accent
          />
          <SliderControl
            id="slider-disk-brightness"
            label="Brightness"
            value={params.diskBrightness}
            min={0}
            max={3}
            step={0.05}
            displayFn={(v) => `${v.toFixed(2)}×`}
            onChange={(v) => setParam('diskBrightness', v)}
            accent
          />
          <SliderControl
            id="slider-disk-inner"
            label="Inner Radius"
            value={params.diskInnerRadius}
            min={0.5}
            max={3}
            step={0.1}
            displayFn={(v) => `${v.toFixed(1)}× ISCO`}
            onChange={(v) => setParam('diskInnerRadius', v)}
          />
          <SliderControl
            id="slider-disk-outer"
            label="Outer Radius"
            value={params.diskOuterRadius}
            min={3}
            max={40}
            step={0.5}
            displayFn={(v) => `${v.toFixed(1)} rₛ`}
            onChange={(v) => setParam('diskOuterRadius', v)}
          />
        </>
      )}
    </div>
  );
}

// ── Camera Section ────────────────────────────────────────────────
function CameraSection() {
  const { params, setParam } = useSimulationStore();

  return (
    <div className="control-group">
      <SliderControl
        id="slider-sim-speed"
        label="Simulation Speed"
        value={params.simulationSpeed}
        min={0}
        max={10}
        step={0.1}
        displayFn={(v) => `${v.toFixed(1)}×`}
        onChange={(v) => setParam('simulationSpeed', v)}
      />
      <SliderControl
        id="slider-time-scale"
        label="Time Scale"
        value={params.timeScale}
        min={0.01}
        max={100}
        step={0.01}
        displayFn={(v) => {
          if (v >= 1) return `${v.toFixed(0)}× real`;
          return `1/${(1 / v).toFixed(0)} real`;
        }}
        onChange={(v) => setParam('timeScale', v)}
      />
      <ToggleControl
        id="toggle-auto-rotate"
        label="Auto-Rotate Camera"
        value={params.cameraAutoRotate}
        onChange={(v) => setParam('cameraAutoRotate', v)}
      />
      {params.cameraAutoRotate && (
        <SliderControl
          id="slider-rotate-speed"
          label="Rotation Speed"
          value={params.cameraAutoRotateSpeed}
          min={0.05}
          max={3}
          step={0.05}
          displayFn={(v) => `${v.toFixed(2)} rad/s`}
          onChange={(v) => setParam('cameraAutoRotateSpeed', v)}
        />
      )}
    </div>
  );
}

// ── Rendering Section ─────────────────────────────────────────────
function RenderingSection() {
  const { params, setParam } = useSimulationStore();

  const QUALITY_OPTIONS = ['low', 'medium', 'high', 'ultra'];

  return (
    <div className="control-group">
      <div className="section-label">Quality Preset</div>
      <div className="quality-selector">
        {QUALITY_OPTIONS.map((q) => (
          <button
            key={q}
            id={`quality-${q}`}
            className={`quality-btn ${params.renderQuality === q ? 'active' : ''}`}
            onClick={() => setParam('renderQuality', q)}
          >
            {q[0].toUpperCase() + q.slice(1)}
          </button>
        ))}
      </div>

      <div style={{ height: 4 }} />

      <SliderControl
        id="slider-bloom"
        label="Bloom Intensity"
        value={params.bloomIntensity}
        min={0}
        max={3}
        step={0.05}
        displayFn={(v) => v.toFixed(2)}
        onChange={(v) => setParam('bloomIntensity', v)}
      />
      <SliderControl
        id="slider-lensing"
        label="Lensing Strength"
        value={params.lensingStrength}
        min={0}
        max={2}
        step={0.05}
        displayFn={(v) => `${v.toFixed(2)}×`}
        onChange={(v) => setParam('lensingStrength', v)}
      />
      <div className="section-label" style={{ marginTop: 'var(--space-4)' }}>Background Environment</div>
      <div className="quality-selector">
        {QUALITY_OPTIONS.map((q) => (
          <button
            key={`bg-${q}`}
            id={`bg-quality-${q}`}
            className={`quality-btn ${params.backgroundQuality === q ? 'active' : ''}`}
            onClick={() => setParam('backgroundQuality', q)}
          >
            {q[0].toUpperCase() + q.slice(1)}
          </button>
        ))}
      </div>
      <div style={{ height: 4 }} />

      <SliderControl
        id="slider-star-density"
        label="Star Density Multiplier"
        value={params.starDensity}
        min={0}
        max={1}
        step={0.01}
        displayFn={(v) => `${(v * 100).toFixed(0)}%`}
        onChange={(v) => setParam('starDensity', v)}
      />

      <ToggleControl
        id="toggle-motion-blur"
        label="Motion Blur"
        value={params.motionBlur}
        onChange={(v) => setParam('motionBlur', v)}
      />
      <ToggleControl
        id="toggle-chromatic-aberration"
        label="Chromatic Aberration"
        value={params.chromaticAberration}
        onChange={(v) => setParam('chromaticAberration', v)}
      />
      <ToggleControl
        id="toggle-nebula"
        label="Show Nebula"
        value={params.nebulaEnabled}
        onChange={(v) => setParam('nebulaEnabled', v)}
      />
    </div>
  );
}

// ── AI Mode Section ───────────────────────────────────────────────
function AISection() {
  const { params, setParam } = useSimulationStore();
  const { openPanel } = useUIStore();

  const AI_MODES = [
    { id: 'off',     label: 'Off',     desc: 'No AI assistance' },
    { id: 'passive', label: 'Passive', desc: 'Observations on demand' },
    { id: 'active',  label: 'Active',  desc: 'Continuous analysis' },
  ];

  return (
    <div className="control-group">
      <div className="section-label">AI Mode</div>
      {AI_MODES.map((m) => (
        <button
          key={m.id}
          id={`ai-mode-${m.id}`}
          className={`bh-type-btn ${params.aiAssistanceMode === m.id ? 'active' : ''}`}
          style={{ textAlign: 'left', padding: 'var(--space-3)' }}
          onClick={() => setParam('aiAssistanceMode', m.id)}
        >
          <div className="bh-type-name" style={{ textAlign: 'left' }}>{m.label}</div>
          <div className="bh-type-desc" style={{ textAlign: 'left' }}>{m.desc}</div>
        </button>
      ))}

      <button
        id="btn-open-ai-panel"
        className="btn btn-primary"
        style={{ marginTop: 'var(--space-2)', width: '100%', justifyContent: 'center' }}
        onClick={() => openPanel('ai')}
      >
        <IconAI /> Open AI Assistant
      </button>
    </div>
  );
}

// ── Main Sidebar ──────────────────────────────────────────────────
export default function Sidebar() {
  const { activeSidebarSection, setActiveSidebarSection } = useUIStore();
  const { reset, physics, runtime } = useSimulationStore();

  const sectionMap = {
    blackhole: <BlackHoleSection />,
    disk:      <AccretionDiskSection />,
    camera:    <CameraSection />,
    render:    <RenderingSection />,
    ai:        <AISection />,
  };

  const formatSimTime = (seconds) => {
    if (seconds < 60) return `${seconds.toFixed(1)} s`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)} min`;
    return `${(seconds / 3600).toFixed(2)} hr`;
  };

  return (
    <aside className="sidebar panel animate-slide-in-left" role="complementary" aria-label="Simulation Controls">
      <div className="sidebar-header">
        <div className="section-label" style={{ marginBottom: 0 }}>
          Controls
        </div>
        <SectionTabs
          active={activeSidebarSection}
          onChange={setActiveSidebarSection}
        />
      </div>

      <div className="sidebar-content">
        {/* Sim Time Strip */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(0,4,12,0.6)',
          border: '1px solid var(--glass-border)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-2) var(--space-3)',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="data-label">Simulation Time</span>
            <span className="data-value" style={{ fontSize: 'var(--text-sm)' }}>
              {formatSimTime(runtime.simulationTime)}
            </span>
          </div>
          <button
            id="btn-reset-simulation"
            className="btn btn-ghost btn-icon"
            onClick={reset}
            data-tooltip="Reset simulation to defaults"
            aria-label="Reset"
          >
            <IconReset />
          </button>
        </div>

        {/* Physics Quick Read */}
        <div style={{
          background: 'rgba(0,180,216,0.04)',
          border: '1px solid rgba(0,180,216,0.12)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-3)',
        }}>
          <div className="section-label" style={{ marginBottom: 'var(--space-3)' }}>Live Physics</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
            <div>
              <div className="data-label">rₛ</div>
              <div className="data-value" style={{ fontSize: 'var(--text-sm)' }}>
                {physics.schwarzschildRadiusKm?.toFixed(2)} km
              </div>
            </div>
            <div>
              <div className="data-label">Time Dilation</div>
              <div className="data-value" style={{ fontSize: 'var(--text-sm)' }}>
                {physics.timeDilationFactor?.toFixed(4)}
              </div>
            </div>
            <div>
              <div className="data-label">Redshift z</div>
              <div className="data-value" style={{ fontSize: 'var(--text-sm)' }}>
                {isFinite(physics.redshift) ? physics.redshift?.toFixed(4) : '∞'}
              </div>
            </div>
            <div>
              <div className="data-label">vₑₛc/c</div>
              <div className="data-value" style={{ fontSize: 'var(--text-sm)' }}>
                {physics.escapeVelocityFractionC?.toFixed(4)}
              </div>
            </div>
          </div>
        </div>

        {/* Active Section Content */}
        <div style={{ animation: 'fadeIn 0.25s ease both' }} key={activeSidebarSection}>
          {sectionMap[activeSidebarSection] ?? null}
        </div>
      </div>
    </aside>
  );
}
