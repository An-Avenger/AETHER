// ═══════════════════════════════════════════════════════════════════
// AETHER — Voice Command Registry
// Maps spoken phrases to simulation actions
// ═══════════════════════════════════════════════════════════════════

/**
 * Process a spoken transcript and return an action
 * @param {string} transcript - lowercased transcript
 * @returns {{action: string, params?: object, feedback: string} | null}
 */
export function parseVoiceCommand(transcript) {
  const t = transcript.trim().toLowerCase();

  // ── Pause / Resume ────────────────────────────────────────────────
  if (t.includes('pause') || t.includes('stop') || t.includes('freeze')) {
    return { action: 'pause', feedback: 'Simulation paused' };
  }
  if (t.includes('resume') || t.includes('play') || t.includes('continue') || t.includes('start')) {
    return { action: 'resume', feedback: 'Simulation resumed' };
  }

  // ── Reset ─────────────────────────────────────────────────────────
  if (t.includes('reset') || t.includes('default')) {
    return { action: 'reset', feedback: 'Simulation reset to defaults' };
  }

  // ── Mass changes ──────────────────────────────────────────────────
  const massMatch = t.match(/(?:set\s+)?mass\s+(?:to\s+)?(\d+(?:\.\d+)?)/);
  if (massMatch) {
    const mass = parseFloat(massMatch[1]);
    if (mass > 0 && mass <= 100) {
      return { action: 'setParam', params: { key: 'mass', value: mass }, feedback: `Mass set to ${mass} M☉` };
    }
  }
  if (t.includes('increase mass') || t.includes('more mass') || t.includes('bigger')) {
    return { action: 'adjustParam', params: { key: 'mass', delta: 5 }, feedback: 'Mass increased by 5 M☉' };
  }
  if (t.includes('decrease mass') || t.includes('less mass') || t.includes('smaller')) {
    return { action: 'adjustParam', params: { key: 'mass', delta: -5 }, feedback: 'Mass decreased by 5 M☉' };
  }

  // ── Spin ──────────────────────────────────────────────────────────
  if (t.includes('kerr') || t.includes('spinning') || t.includes('rotating')) {
    return { action: 'setParam', params: { key: 'blackHoleType', value: 'kerr' }, feedback: 'Switched to Kerr black hole' };
  }
  if (t.includes('schwarzschild') || t.includes('non-rotating') || t.includes('non rotating')) {
    return { action: 'setParam', params: { key: 'blackHoleType', value: 'schwarzschild' }, feedback: 'Switched to Schwarzschild black hole' };
  }
  const spinMatch = t.match(/spin\s+(?:to\s+)?(\d+(?:\.\d+)?)/);
  if (spinMatch) {
    const spin = Math.min(parseFloat(spinMatch[1]), 0.998);
    return { action: 'setParam', params: { key: 'spin', value: spin }, feedback: `Spin set to ${spin}` };
  }
  if (t.includes('maximum spin') || t.includes('max spin')) {
    return { action: 'setParam', params: { key: 'spin', value: 0.998 }, feedback: 'Spin set to maximum (0.998)' };
  }

  // ── Observer distance ─────────────────────────────────────────────
  if (t.includes('zoom in') || t.includes('closer') || t.includes('move in')) {
    return { action: 'adjustParam', params: { key: 'observerDistance', delta: -10 }, feedback: 'Moving closer' };
  }
  if (t.includes('zoom out') || t.includes('further') || t.includes('move out') || t.includes('farther')) {
    return { action: 'adjustParam', params: { key: 'observerDistance', delta: 10 }, feedback: 'Moving further away' };
  }

  // ── Disk toggle ───────────────────────────────────────────────────
  if (t.includes('show disk') || t.includes('enable disk') || t.includes('turn on disk')) {
    return { action: 'setParam', params: { key: 'diskEnabled', value: true }, feedback: 'Accretion disk enabled' };
  }
  if (t.includes('hide disk') || t.includes('disable disk') || t.includes('turn off disk') || t.includes('no disk')) {
    return { action: 'setParam', params: { key: 'diskEnabled', value: false }, feedback: 'Accretion disk disabled' };
  }

  // ── Speed ─────────────────────────────────────────────────────────
  if (t.includes('faster') || t.includes('speed up')) {
    return { action: 'adjustParam', params: { key: 'simulationSpeed', delta: 1 }, feedback: 'Simulation speed increased' };
  }
  if (t.includes('slower') || t.includes('slow down')) {
    return { action: 'adjustParam', params: { key: 'simulationSpeed', delta: -0.5 }, feedback: 'Simulation speed decreased' };
  }

  // ── Camera ────────────────────────────────────────────────────────
  if (t.includes('auto rotate') || t.includes('orbit')) {
    return { action: 'setParam', params: { key: 'cameraAutoRotate', value: true }, feedback: 'Camera auto-rotate enabled' };
  }
  if (t.includes('stop rotate') || t.includes('stop orbit') || t.includes('no rotate')) {
    return { action: 'setParam', params: { key: 'cameraAutoRotate', value: false }, feedback: 'Camera auto-rotate disabled' };
  }

  // ── Presets ────────────────────────────────────────────────────────
  if (t.includes('sagittarius') || t.includes('sgr a')) {
    return { action: 'loadPreset', params: { presetId: 'sgr-a-star' }, feedback: 'Loading Sagittarius A*' };
  }
  if (t.includes('m87') || t.includes('messier 87')) {
    return { action: 'loadPreset', params: { presetId: 'm87-star' }, feedback: 'Loading M87*' };
  }
  if (t.includes('ton 618') || t.includes('ton618')) {
    return { action: 'loadPreset', params: { presetId: 'ton-618' }, feedback: 'Loading TON 618' };
  }
  if (t.includes('cygnus') || t.includes('cyg x')) {
    return { action: 'loadPreset', params: { presetId: 'cygnus-x1' }, feedback: 'Loading Cygnus X-1' };
  }

  // ── Panels ────────────────────────────────────────────────────────
  if (t.includes('open ai') || t.includes('show ai') || t.includes('ai assistant')) {
    return { action: 'togglePanel', params: { panel: 'ai' }, feedback: 'Toggling AI panel' };
  }
  if (t.includes('timeline') || t.includes('clock')) {
    return { action: 'togglePanel', params: { panel: 'timeline' }, feedback: 'Toggling timeline' };
  }
  if (t.includes('gravitational wave') || t.includes('grav wave')) {
    return { action: 'togglePanel', params: { panel: 'gravWaves' }, feedback: 'Toggling gravitational wave panel' };
  }
  if (t.includes('report') || t.includes('generate report') || t.includes('pdf')) {
    return { action: 'togglePanel', params: { panel: 'report' }, feedback: 'Opening report generator' };
  }

  // ── Screenshot ────────────────────────────────────────────────────
  if (t.includes('screenshot') || t.includes('capture') || t.includes('snap')) {
    return { action: 'screenshot', feedback: 'Screenshot captured' };
  }

  // ── Help ──────────────────────────────────────────────────────────
  if (t.includes('help') || t.includes('what can you do') || t.includes('commands')) {
    return { action: 'help', feedback: 'Available: pause, resume, reset, set mass, zoom in/out, kerr, schwarzschild, load preset, screenshot, open AI, report' };
  }

  return null; // Unrecognized
}
