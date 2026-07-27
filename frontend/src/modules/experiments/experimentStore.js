// ═══════════════════════════════════════════════════════════════════
// AETHER — Experiment Snapshot Store
// Save, load, compare simulation configurations via localStorage
// ═══════════════════════════════════════════════════════════════════

const STORAGE_KEY = 'aether_experiments';

/**
 * Get all saved experiments from localStorage
 * @returns {Array<{id, name, timestamp, params, physics}>}
 */
export function getSavedExperiments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Save a new experiment snapshot
 * @param {string} name - user-provided name
 * @param {object} params - simulation params
 * @param {object} physics - derived physics
 * @returns {object} the saved experiment
 */
export function saveExperiment(name, params, physics) {
  const experiments = getSavedExperiments();
  const experiment = {
    id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name || `Experiment ${experiments.length + 1}`,
    timestamp: new Date().toISOString(),
    params: { ...params },
    physics: { ...physics },
  };
  experiments.push(experiment);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(experiments));
  return experiment;
}

/**
 * Delete an experiment by ID
 * @param {string} id
 */
export function deleteExperiment(id) {
  const experiments = getSavedExperiments().filter(e => e.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(experiments));
}

/**
 * Delete all saved experiments
 */
export function clearAllExperiments() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Compare two experiment snapshots and return diffs
 * @param {object} exp1 - first experiment
 * @param {object} exp2 - second experiment
 * @returns {Array<{key, label, v1, v2, diff, unit}>}
 */
export function compareExperiments(exp1, exp2) {
  const comparisons = [
    { key: 'mass', label: 'Mass', unit: 'M☉' },
    { key: 'spin', label: 'Spin a/M', unit: '' },
    { key: 'observerDistance', label: 'Observer Distance', unit: 'rₛ' },
    { key: 'observerAngle', label: 'Inclination', unit: '°' },
    { key: 'blackHoleType', label: 'BH Type', unit: '' },
    { key: 'diskTemperatureK', label: 'Disk Temp', unit: 'K' },
    { key: 'diskDensity', label: 'Disk Density', unit: '%', transform: v => (v * 100).toFixed(0) },
    { key: 'simulationSpeed', label: 'Sim Speed', unit: '×' },
  ];

  const physicsDiffs = [
    { key: 'timeDilationFactor', label: 'Time Dilation', unit: '' },
    { key: 'redshift', label: 'Redshift z', unit: '' },
    { key: 'escapeVelocityFractionC', label: 'vₑₛc/c', unit: '' },
    { key: 'schwarzschildRadiusKm', label: 'rₛ', unit: 'km' },
  ];

  const results = [];

  comparisons.forEach(({ key, label, unit, transform }) => {
    const v1 = exp1.params[key];
    const v2 = exp2.params[key];
    const d1 = transform ? transform(v1) : v1;
    const d2 = transform ? transform(v2) : v2;
    const diff = typeof v1 === 'number' && typeof v2 === 'number' ? v2 - v1 : null;
    results.push({ key, label, v1: d1, v2: d2, diff, unit });
  });

  physicsDiffs.forEach(({ key, label, unit }) => {
    const v1 = exp1.physics?.[key] ?? 0;
    const v2 = exp2.physics?.[key] ?? 0;
    const diff = v2 - v1;
    results.push({
      key: `physics.${key}`,
      label,
      v1: isFinite(v1) ? v1 : '∞',
      v2: isFinite(v2) ? v2 : '∞',
      diff: isFinite(diff) ? diff : null,
      unit,
    });
  });

  return results;
}

/**
 * Export experiments as JSON download
 */
export function exportExperimentsJSON() {
  const experiments = getSavedExperiments();
  const blob = new Blob([JSON.stringify(experiments, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `AETHER_Experiments_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Import experiments from JSON
 * @param {File} file
 * @returns {Promise<number>} number imported
 */
export async function importExperimentsJSON(file) {
  const text = await file.text();
  const imported = JSON.parse(text);
  if (!Array.isArray(imported)) throw new Error('Invalid format');
  const existing = getSavedExperiments();
  const merged = [...existing, ...imported.map(e => ({
    ...e,
    id: `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  }))];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  return imported.length;
}
