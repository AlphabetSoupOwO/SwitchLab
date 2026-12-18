import type { ForceCurvePoint, SwitchProfile } from '../types/switch';
import { sanitizeDownstrokeCurve } from './curveSanitizer';

export const CHART_PAD = { top: 14, right: 16, bottom: 26, left: 36 };
export const MAX_MM = 4.2;
export const MAX_GF = 100;

export function createCurveScales(w: number, h: number, maxGf = MAX_GF) {
  const plotW = w - CHART_PAD.left - CHART_PAD.right;
  const plotH = h - CHART_PAD.top - CHART_PAD.bottom;
  const toX = (mm: number) => CHART_PAD.left + (Math.max(0, Math.min(MAX_MM, mm)) / MAX_MM) * plotW;
  const toY = (gf: number) => CHART_PAD.top + plotH - (Math.max(0, Math.min(maxGf, gf)) / maxGf) * plotH;
  const buildPath = (pts: ForceCurvePoint[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.mm).toFixed(1)} ${toY(p.gf).toFixed(1)}`).join(' ');
  return { plotW, plotH, toX, toY, buildPath };
}

export function findNearestForcePoint(pts: ForceCurvePoint[], mm: number): ForceCurvePoint {
  return pts.reduce((prev, curr) => (Math.abs(curr.mm - mm) < Math.abs(prev.mm - mm) ? curr : prev));
}

export function getSpringAdjustedCurve(sw: SwitchProfile, springSwapWeight: number | null): ForceCurvePoint[] {
  const clean = sanitizeDownstrokeCurve(sw.forceCurve);
  const base = clean.length >= 4 ? clean : sw.forceCurve;
  if (!springSwapWeight || !sw.bottomOutForce || base.length === 0) return base;

  const maxMm = Math.max(1, base[base.length - 1]?.mm || sw.totalTravel);
  const delta = springSwapWeight - sw.bottomOutForce;
  return base.map((pt) => {
    const progress = Math.max(0, Math.min(1, pt.mm / maxMm));
    const adjusted = pt.gf + delta * (0.42 + 0.58 * progress);
    return { mm: pt.mm, gf: Math.max(12, Math.min(125, Math.round(adjusted))) };
  });
}
