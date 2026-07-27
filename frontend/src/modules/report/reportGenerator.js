// ═══════════════════════════════════════════════════════════════════
// AETHER — Scientific Report PDF Generator
// Produces a professional research-grade PDF of the current
// simulation state, physics observables, and user annotations
// ═══════════════════════════════════════════════════════════════════

import { jsPDF } from 'jspdf';
import {
  computeSchwarzschildRadius,
  computePhotonSphereRadius,
  computeISCO,
  computeEscapeVelocity,
  computeTimeDilation,
  computeRedshift,
  PHYSICS_CONSTANTS,
} from '../../store/simulationStore';

// ── Colors ──────────────────────────────────────────────────────────
const CYAN   = [0, 180, 216];
const PURPLE = [180, 77, 255];
const GOLD   = [255, 180, 0];
const WHITE  = [220, 225, 240];
const MUTED  = [110, 120, 140];
const DARK   = [8, 8, 24];

// ── Helper: draw a horizontal gradient line ─────────────────────────
function drawGradientLine(doc, y, w) {
  doc.setDrawColor(...CYAN);
  doc.setLineWidth(0.3);
  doc.line(20, y, w - 20, y);
}

// ── Helper: section heading ─────────────────────────────────────────
function sectionHeading(doc, text, y) {
  doc.setFontSize(13);
  doc.setTextColor(...CYAN);
  doc.setFont('helvetica', 'bold');
  doc.text(text, 20, y);
  drawGradientLine(doc, y + 2, doc.internal.pageSize.getWidth());
  return y + 10;
}

// ── Helper: key-value row ───────────────────────────────────────────
function kvRow(doc, label, value, unit, y) {
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text(label, 24, y);
  doc.setTextColor(...WHITE);
  doc.setFont('courier', 'normal');
  doc.text(`${value}`, 100, y);
  if (unit) {
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.text(unit, 160, y);
  }
  return y + 5.5;
}

// ── Format numbers ──────────────────────────────────────────────────
function fmtSci(n, digits = 4) {
  if (!isFinite(n)) return '∞';
  if (Math.abs(n) < 0.01 || Math.abs(n) > 1e6) return n.toExponential(digits);
  return n.toFixed(digits);
}

// ═══════════════════════════════════════════════════════════════════
// Main export function
// ═══════════════════════════════════════════════════════════════════
export function generateReport(params, physics, runtime, options = {}) {
  const {
    title = 'AETHER Simulation Report',
    author = 'AETHER Platform',
    notes = '',
    includeEquations = true,
  } = options;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // ── Page background ───────────────────────────────────────────────
  doc.setFillColor(...DARK);
  doc.rect(0, 0, W, H, 'F');

  // ── Title Block ───────────────────────────────────────────────────
  let y = 20;

  doc.setFontSize(24);
  doc.setTextColor(...CYAN);
  doc.setFont('helvetica', 'bold');
  doc.text('◉ AETHER', 20, y);
  y += 8;

  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.text('AI-Enhanced Event Horizon Exploration & Relativistic Simulation Platform', 20, y);
  y += 10;

  doc.setFontSize(14);
  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 20, y);
  y += 6;

  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toISOString()}`, 20, y);
  doc.text(`Author: ${author}`, 110, y);
  y += 4;
  drawGradientLine(doc, y, W);
  y += 8;

  // ── 1. Black Hole Configuration ───────────────────────────────────
  y = sectionHeading(doc, '1. BLACK HOLE CONFIGURATION', y);

  y = kvRow(doc, 'Type', params.blackHoleType.toUpperCase(), '', y);
  y = kvRow(doc, 'Mass', fmtSci(params.mass, 2), 'M☉', y);
  if (params.blackHoleType === 'kerr') {
    y = kvRow(doc, 'Spin (a/M)', fmtSci(params.spin, 3), '', y);
  }
  y = kvRow(doc, 'Observer Distance', fmtSci(params.observerDistance, 1), 'rₛ', y);
  y = kvRow(doc, 'Inclination', `${params.observerAngle}`, '°', y);
  y += 4;

  // ── 2. Derived Physics ────────────────────────────────────────────
  y = sectionHeading(doc, '2. DERIVED PHYSICS OBSERVABLES', y);

  const rs = computeSchwarzschildRadius(params.mass);
  y = kvRow(doc, 'Schwarzschild Radius rₛ', fmtSci(rs / 1000, 4), 'km', y);
  y = kvRow(doc, 'Photon Sphere rph', fmtSci(computePhotonSphereRadius(params.mass) / 1000, 4), 'km', y);
  y = kvRow(doc, 'ISCO Radius', fmtSci(computeISCO(params.mass, params.spin) / 1000, 4), 'km', y);
  y = kvRow(doc, 'Escape Velocity vₑₛc/c', fmtSci(physics.escapeVelocityFractionC, 6), '', y);
  y = kvRow(doc, 'Time Dilation Δt\'/Δt', fmtSci(physics.timeDilationFactor, 6), '', y);
  y = kvRow(doc, 'Gravitational Redshift z', fmtSci(physics.redshift, 6), '', y);
  y = kvRow(doc, 'Light Deflection', fmtSci(physics.deflectionAngleDeg, 6), '°', y);
  y += 4;

  // ── 3. Accretion Disk ─────────────────────────────────────────────
  y = sectionHeading(doc, '3. ACCRETION DISK PARAMETERS', y);

  y = kvRow(doc, 'Enabled', params.diskEnabled ? 'YES' : 'NO', '', y);
  if (params.diskEnabled) {
    y = kvRow(doc, 'Density', `${(params.diskDensity * 100).toFixed(0)}`, '%', y);
    y = kvRow(doc, 'Temperature (inner)', fmtSci(params.diskTemperatureK, 2), 'K', y);
    y = kvRow(doc, 'Brightness', `${params.diskBrightness.toFixed(2)}`, '×', y);
    y = kvRow(doc, 'Inner Radius', `${params.diskInnerRadius.toFixed(1)}`, '× ISCO', y);
    y = kvRow(doc, 'Outer Radius', `${params.diskOuterRadius.toFixed(1)}`, 'rₛ', y);
  }
  y += 4;

  // ── 4. Equations Reference ────────────────────────────────────────
  if (includeEquations) {
    y = sectionHeading(doc, '4. EQUATIONS REFERENCE', y);

    const equations = [
      ['Schwarzschild Radius', 'rₛ = 2GM/c²'],
      ['Photon Sphere', 'rph = 3GM/c² = 1.5 rₛ'],
      ['Time Dilation', 'Δτ/Δt = √(1 - rₛ/r)'],
      ['Gravitational Redshift', 'z = 1/√(1 - rₛ/r) - 1'],
      ['Escape Velocity', 'vₑₛc = c√(rₛ/r)'],
      ['Light Deflection', 'α = 4GM/bc² (weak field)'],
      ['ISCO (Schwarzschild)', 'rISCO = 3rₛ = 6GM/c²'],
    ];

    equations.forEach(([name, eq]) => {
      doc.setFontSize(8);
      doc.setTextColor(...PURPLE);
      doc.setFont('courier', 'bold');
      doc.text(eq, 28, y);
      doc.setTextColor(...MUTED);
      doc.setFont('helvetica', 'normal');
      doc.text(`← ${name}`, 120, y);
      y += 5;
    });
    y += 4;
  }

  // ── 5. Rendering Configuration ────────────────────────────────────
  y = sectionHeading(doc, `${includeEquations ? '5' : '4'}. RENDERING CONFIGURATION`, y);

  y = kvRow(doc, 'Quality', params.renderQuality.toUpperCase(), '', y);
  y = kvRow(doc, 'Bloom', `${params.bloomIntensity.toFixed(2)}`, '', y);
  y = kvRow(doc, 'Lensing Strength', `${params.lensingStrength.toFixed(2)}`, '×', y);
  y = kvRow(doc, 'Background', params.backgroundQuality.toUpperCase(), '', y);
  y += 4;

  // ── 6. Runtime ────────────────────────────────────────────────────
  const secNum = includeEquations ? '6' : '5';
  y = sectionHeading(doc, `${secNum}. SIMULATION RUNTIME`, y);

  const simSec = runtime?.simulationTime ?? 0;
  y = kvRow(doc, 'Simulation Time', `${simSec.toFixed(2)}`, 's', y);
  y = kvRow(doc, 'Simulation Speed', `${params.simulationSpeed}`, '×', y);
  y += 4;

  // ── User Notes ────────────────────────────────────────────────────
  if (notes.trim()) {
    y = sectionHeading(doc, 'NOTES', y);
    doc.setFontSize(9);
    doc.setTextColor(...WHITE);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(notes, W - 50);
    doc.text(lines, 24, y);
    y += lines.length * 4.5;
  }

  // ── Footer ────────────────────────────────────────────────────────
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.text('AETHER v1.0 — AI-Enhanced Event Horizon Exploration & Relativistic Simulation', 20, H - 10);
  doc.text(`Constants: G=${PHYSICS_CONSTANTS.G}, c=${PHYSICS_CONSTANTS.c} m/s`, 20, H - 6);
  doc.text(`Page 1 of 1`, W - 35, H - 10);

  return doc;
}

/**
 * Generate and auto-download the PDF
 */
export function downloadReport(params, physics, runtime, options = {}) {
  const doc = generateReport(params, physics, runtime, options);
  const filename = `AETHER_Report_${new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')}.pdf`;
  doc.save(filename);
  return filename;
}
