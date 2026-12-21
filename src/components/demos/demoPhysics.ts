import type { SwitchType } from '../../types/switch';

export interface StrokeKinematics {
  /** Normalized keycap travel depth: 0 = rest at top, 1 = fully bottomed out. */
  depth: number;
  /** Signed travel velocity approximation (positive = downward). */
  velocity: number;
  /** Acoustic spike 0..1 when hitting the bottom housing floor. */
  impactPulse: number;
  /** Acoustic spike 0..1 when crossing actuation / tactile bump (~2.0mm). */
  actuationPulse: number;
  /** Acoustic spike 0..1 when snapping back against the top housing. */
  topOutPulse: number;
  /** Discrete stage index (0=pre-travel, 1=actuation, 2=bottom-out, 3=top-out). */
  phaseIndex: 0 | 1 | 2 | 3;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function normalizePhase(phase: number): number {
  if (!Number.isFinite(phase)) return 0;
  const wrapped = phase % 1;
  return wrapped < 0 ? wrapped + 1 : wrapped;
}

/** Smooth cubic easing for realistic finger acceleration and spring rebound. */
export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Converts a linear 0..1 cycle into asymmetric mechanical keystroke kinematics:
 * fast downstroke -> bottom-out dwell -> snappy spring return -> rest.
 */
export function getStrokeDepth(phase: number): number {
  const p = normalizePhase(phase);
  if (p < 0.22) {
    const t = p / 0.22;
    return Math.pow(t, 1.55);
  }
  if (p < 0.36) return 1;
  if (p < 0.78) {
    const t = (p - 0.36) / 0.42;
    const base = 1 - easeOutCubic(t);
    const microBounce = Math.sin(t * Math.PI * 2.2) * Math.exp(-t * 5.0) * 0.032;
    return clamp01(base + microBounce);
  }
  return 0;
}

export function getStrokeKinematics(phase: number): StrokeKinematics {
  const p = normalizePhase(phase);
  const depth = getStrokeDepth(p);
  const prevDepth = getStrokeDepth(p - 0.012);
  const velocity = (depth - prevDepth) / 0.012;

  const impactPulse = p >= 0.19 && p <= 0.42 ? Math.exp(-Math.pow((p - 0.24) / 0.065, 2)) : 0;
  const actuationPulse = p >= 0.08 && p <= 0.25 ? Math.exp(-Math.pow((p - 0.155) / 0.036, 2)) : 0;
  const topOutPulse = p >= 0.66 && p <= 0.88 ? Math.exp(-Math.pow((p - 0.75) / 0.052, 2)) : 0;

  let phaseIndex: 0 | 1 | 2 | 3 = 0;
  if (p >= 0.09 && p < 0.22) phaseIndex = 1;
  else if (p >= 0.22 && p < 0.39) phaseIndex = 2;
  else if (p >= 0.39 && p < 0.84) phaseIndex = 3;

  return { depth, velocity, impactPulse, actuationPulse, topOutPulse, phaseIndex };
}

/** Builds a smooth helical spring SVG path compressed between topY and bottomY. */
export function buildHelicalSpringPath(
  centerX: number,
  topY: number,
  bottomY: number,
  halfWidth: number,
  coils = 6
): string {
  const span = Math.max(8, bottomY - topY);
  const segments = coils * 2;
  const stepY = span / segments;
  const points: string[] = [`M${centerX.toFixed(1)} ${bottomY.toFixed(1)}`];

  for (let i = 1; i < segments; i += 1) {
    const dir = i % 2 === 1 ? 1 : -1;
    const x = centerX + dir * halfWidth;
    const y = bottomY - i * stepY;
    points.push(`L${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  points.push(`L${centerX.toFixed(1)} ${topY.toFixed(1)}`);
  return points.join(' ');
}

export interface ForceCurvePoint {
  x: number;
  y: number;
  gf: number;
  travelMm: number;
}

/** Evaluates realistic force-travel coordinates across Linear, Tactile, and Clicky curves. */
export function evalForceCurvePoint(
  mode: SwitchType,
  tInput: number,
  x0 = 46,
  x1 = 304,
  yBottom = 148,
  yTop = 28
): ForceCurvePoint {
  const t = clamp01(tInput);
  const travelMm = t * 4.0;
  let gf = 36 + t * 28;

  if (mode === 'tactile') {
    const bump = Math.exp(-Math.pow((t - 0.30) / 0.135, 2)) * 22;
    const dip = Math.exp(-Math.pow((t - 0.50) / 0.11, 2)) * 6;
    gf = 34 + t * 27 + bump - dip;
  } else if (mode === 'clicky') {
    const rise = Math.exp(-Math.pow((t - 0.31) / 0.10, 2)) * 28;
    const snapDrop = t > 0.35 ? Math.exp(-Math.pow((t - 0.43) / 0.075, 2)) * 18 : 0;
    gf = 35 + t * 26 + rise - snapDrop;
  }

  gf = Math.max(20, Math.min(82, gf));
  const normY = (gf - 20) / 62;
  return {
    x: x0 + t * (x1 - x0),
    y: yBottom - normY * (yBottom - yTop),
    gf: Math.round(gf),
    travelMm,
  };
}

export function buildForceCurvePath(
  mode: SwitchType,
  steps = 48,
  x0 = 46,
  x1 = 304,
  yBottom = 148,
  yTop = 28
): string {
  const count = Math.max(4, steps);
  const cmds: string[] = [];
  for (let i = 0; i <= count; i += 1) {
    const pt = evalForceCurvePoint(mode, i / count, x0, x1, yBottom, yTop);
    cmds.push(`${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  }
  return cmds.join(' ');
}

/** Generates a scrolling oscilloscope waveform (smooth silky PTFE vs jagged dry rail scratch). */
export function buildOscilloscopePath(
  xStart: number,
  xEnd: number,
  centerY: number,
  phase: number,
  roughness: number,
  amplitude: number,
  samples = 42
): string {
  const r = clamp01(roughness);
  const count = Math.max(6, samples);
  const width = xEnd - xStart;
  const cmds: string[] = [];

  for (let i = 0; i <= count; i += 1) {
    const u = i / count;
    const x = xStart + u * width;
    const envelope = Math.sin(u * Math.PI);
    const smooth = Math.sin(u * Math.PI * 3.5 - phase * Math.PI * 2) * amplitude * 0.65 * envelope;
    const grit =
      (Math.sin(u * 48 + phase * Math.PI * 10) * 0.55 +
        Math.cos(u * 83 - phase * Math.PI * 14) * 0.45) *
      amplitude *
      1.15 *
      r *
      envelope;
    const y = centerY - smooth - grit;
    cmds.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return cmds.join(' ');
}
