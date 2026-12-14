import type { ForceCurvePoint, SwitchProfile } from '../types/switch';

export const CHART_PAD = { top: 14, right: 16, bottom: 26, left: 36 };
export const MAX_MM = 4.2;
export const MAX_GF = 100;

export function createCurveScales(w: number, h: number) {
  const plotW = w - CHART_PAD.left - CHART_PAD.right;
  const plotH = h - CHART_PAD.top - CHART_PAD.bottom;
  const toX = (mm: number) => CHART_PAD.left + (Math.min(MAX_MM, mm) / MAX_MM) * plotW;
  const toY = (gf: number) => CHART_PAD.top + plotH - (Math.min(MAX_GF, gf) / MAX_GF) * plotH;
  const buildPath = (pts: ForceCurvePoint[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.mm).toFixed(1)} ${toY(p.gf).toFixed(1)}`).join(' ');
  return { plotW, plotH, toX, toY, buildPath };
}

export function findNearestForcePoint(pts: ForceCurvePoint[], mm: number): ForceCurvePoint {
  return pts.reduce((prev, curr) => (Math.abs(curr.mm - mm) < Math.abs(prev.mm - mm) ? curr : prev));
}

export function getSpringAdjustedCurve(sw: SwitchProfile, springSwapWeight: number | null): ForceCurvePoint[] {
  if (!springSwapWeight || !sw.bottomOutForce) return sw.forceCurve;
  const delta = springSwapWeight - sw.bottomOutForce;
  const ratio = springSwapWeight / sw.bottomOutForce;
  return sw.forceCurve.map((pt) => {
    const progress = Math.min(1, pt.mm / Math.max(1, sw.totalTravel));
    const adjusted = pt.gf * (0.75 + 0.25 * ratio) + delta * progress * 0.72;
    return { mm: pt.mm, gf: Math.max(15, Math.min(98, Math.round(adjusted))) };
  });
}
