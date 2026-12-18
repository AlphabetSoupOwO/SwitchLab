import type { ForceCurvePoint, SwitchProfile } from '../types/switch';
import { findTactileBumpMetrics } from './curveSanitizer';
import { getSpringAdjustedCurve } from './forceCurveGeometry';

export interface MechanicalCalculus {
  preloadGf: number;
  actuationWorkMj: number;
  totalWorkMj: number;
  springRateGfPerMm: number;
  peakEarlyGf: number;
  tactileDropGf: number;
  tactileDropPct: number;
  bumpSpanMm: number;
  travelRatioPct: number;
  snapbackIndex: number;
  impactVelocityMs: number;
  kineticEnergyMj: number;
  linearityR2: number;
  hysteresisGf: number | null;
  slopeSeries: Array<{ mm: number; gf: number; slopeGfMm: number }>;
}

const GF_MM_TO_MJ = 0.00980665;

function calcLinearityR2(pts: ForceCurvePoint[]): number {
  if (pts.length < 4) return 0.98;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.mm, 0) / n;
  const my = pts.reduce((s, p) => s + p.gf, 0) / n;
  let num = 0, dx2 = 0, dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = pts[i].mm - mx;
    const dy = pts[i].gf - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  if (dx2 <= 0 || dy2 <= 0) return 0.98;
  return Number(Math.max(0, Math.min(1, (num * num) / (dx2 * dy2))).toFixed(3));
}

function fitSpringSlope(pts: ForceCurvePoint[]): number {
  if (pts.length < 3) return 8;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.mm, 0) / n;
  const my = pts.reduce((s, p) => s + p.gf, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    const dx = pts[i].mm - mx;
    num += dx * (pts[i].gf - my);
    den += dx * dx;
  }
  if (den <= 0.05) return 8;
  return Number(Math.max(1, Math.min(35, num / den)).toFixed(2));
}

export function computeMechanicalCalculus(
  sw: SwitchProfile,
  springSwapWeight: number | null = null
): MechanicalCalculus {
  const sorted: ForceCurvePoint[] = getSpringAdjustedCurve(sw, springSwapWeight);
  const preloadPt = sorted.find((p) => p.mm >= 0.08 && p.gf >= 12) || sorted[0];
  const preloadGf = preloadPt?.gf ?? Math.round(sw.actuationForce * 0.58);

  let totalAreaGfMm = 0;
  let actAreaGfMm = 0;
  const slopeSeries: Array<{ mm: number; gf: number; slopeGfMm: number }> = [];

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    const prev = sorted[i - 1];
    let slopeGfMm = 0;
    if (prev) {
      const dx = Math.max(0.05, cur.mm - prev.mm);
      const trap = ((prev.gf + cur.gf) * 0.5) * dx;
      totalAreaGfMm += trap;
      if (cur.mm <= sw.preTravel + 0.08) actAreaGfMm += trap;
      slopeGfMm = Number(((cur.gf - prev.gf) / dx).toFixed(1));
    }
    slopeSeries.push({ mm: cur.mm, gf: cur.gf, slopeGfMm });
  }

  const maxCurveMm = sorted[sorted.length - 1]?.mm ?? sw.totalTravel;
  const bump = findTactileBumpMetrics(sorted, maxCurveMm);
  const hasBump = bump.dropGf >= 4;
  const peakEarlyGf = hasBump ? bump.peakGf : preloadGf;
  const tactileDropGf = bump.dropGf;
  const tactileDropPct = bump.dropPct;
  const bumpSpanMm = bump.bumpSpanMm;

  // Exclude final housing-contact bottom-out uptick when estimating spring rate k
  const lastIdx = sorted.length - 1;
  const hasTerminalContactUptick =
    sorted.length >= 5 &&
    sorted[lastIdx].gf - sorted[lastIdx - 1].gf >= 8 &&
    (sorted[lastIdx].gf - sorted[lastIdx - 1].gf) > Math.max(6, (sorted[lastIdx - 1].gf - sorted[lastIdx - 2].gf) * 2.1);
  const linearEndIdx = hasTerminalContactUptick ? lastIdx : sorted.length;
  const linearStartIdx = hasBump ? Math.min(linearEndIdx - 3, bump.valleyIdx) : (sorted[0]?.gf < 12 ? 1 : 0);
  const linearSegment = sorted.slice(Math.max(0, linearStartIdx), Math.max(linearStartIdx + 3, linearEndIdx));
  const springRateGfPerMm = fitSpringSlope(linearSegment.length >= 3 ? linearSegment : sorted);

  const effectiveBottom = springSwapWeight ?? sw.bottomOutForce;
  const actuationWorkMj = Number((actAreaGfMm * GF_MM_TO_MJ).toFixed(2));
  const totalWorkMj = Number((totalAreaGfMm * GF_MM_TO_MJ).toFixed(2));
  const travelRatioPct = Math.round((sw.preTravel / Math.max(1, sw.totalTravel)) * 100);
  const snapbackIndex = Math.min(99, Math.max(35, Math.round((preloadGf / Math.max(20, effectiveBottom)) * 75 + springRateGfPerMm * 2.2)));
  const impactVelocityMs = Number(
    Math.max(0.14, Math.min(0.36, 0.20 + (sw.totalTravel - sw.preTravel) * 0.042 - (effectiveBottom - 55) * 0.0012)).toFixed(3)
  );
  const kineticEnergyMj = Number((0.5 * 0.0014 * impactVelocityMs * impactVelocityMs * 1000).toFixed(3));
  const rawR2 = !springSwapWeight ? sw.scrapedMetadata?.rawSpecFields?.['curve.linearityR2'] : undefined;
  const computedR2 = calcLinearityR2(hasBump ? sorted.slice(bump.valleyIdx, linearEndIdx) : sorted.slice(sorted[0]?.gf < 12 ? 1 : 0, linearEndIdx));
  const linearityR2 = typeof rawR2 === 'number' && rawR2 >= 0.65 ? rawR2 : computedR2;
  const rawHyst = sw.scrapedMetadata?.rawSpecFields?.['curve.hysteresisGf'];
  const hysteresisGf = typeof rawHyst === 'number' ? rawHyst : null;

  return {
    preloadGf, actuationWorkMj, totalWorkMj, springRateGfPerMm, peakEarlyGf,
    tactileDropGf, tactileDropPct, bumpSpanMm, travelRatioPct, snapbackIndex,
    impactVelocityMs, kineticEnergyMj, linearityR2, hysteresisGf, slopeSeries,
  };
}
