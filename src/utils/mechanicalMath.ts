import type { ForceCurvePoint, SwitchProfile } from '../types/switch';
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

export function computeMechanicalCalculus(
  sw: SwitchProfile,
  springSwapWeight: number | null = null
): MechanicalCalculus {
  const curve: ForceCurvePoint[] = getSpringAdjustedCurve(sw, springSwapWeight);
  const sorted = [...curve].sort((a, b) => a.mm - b.mm);
  const preloadGf = sorted[0]?.gf ?? Math.round(sw.actuationForce * 0.58);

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

  let peakEarlyGf = preloadGf;
  let peakMm = sorted[0]?.mm ?? 0;
  let peakIdx = 0;
  for (let i = 0; i < Math.max(1, sorted.length - 2); i++) {
    if (sorted[i].mm <= sw.totalTravel * 0.72 && sorted[i].gf > peakEarlyGf) {
      peakEarlyGf = sorted[i].gf;
      peakMm = sorted[i].mm;
      peakIdx = i;
    }
  }
  let postMinGf = peakEarlyGf;
  let valleyMm = peakMm;
  for (let i = peakIdx; i < sorted.length - 1; i++) {
    if (sorted[i].gf < postMinGf) { postMinGf = sorted[i].gf; valleyMm = sorted[i].mm; }
  }

  const tactileDropGf = Math.max(0, Math.round(peakEarlyGf - postMinGf));
  const tactileDropPct = peakEarlyGf > 0 ? Math.round((tactileDropGf / peakEarlyGf) * 100) : 0;
  const bumpSpanMm = tactileDropGf >= 4 ? Number(Math.max(0.2, valleyMm - peakMm).toFixed(2)) : 0;

  const tailStart = sorted.find((p) => p.mm >= sw.preTravel) || sorted[0];
  const tailEnd = sorted[sorted.length - 1];
  const tailDx = Math.max(0.4, (tailEnd?.mm ?? sw.totalTravel) - (tailStart?.mm ?? sw.preTravel));
  const springRateGfPerMm = Number((((tailEnd?.gf ?? sw.bottomOutForce) - (tailStart?.gf ?? sw.actuationForce)) / tailDx).toFixed(2));

  const effectiveBottom = springSwapWeight ?? sw.bottomOutForce;
  const actuationWorkMj = Number((actAreaGfMm * GF_MM_TO_MJ).toFixed(2));
  const totalWorkMj = Number((totalAreaGfMm * GF_MM_TO_MJ).toFixed(2));
  const travelRatioPct = Math.round((sw.preTravel / Math.max(1, sw.totalTravel)) * 100);
  const snapbackIndex = Math.min(99, Math.max(35, Math.round((preloadGf / Math.max(20, effectiveBottom)) * 75 + springRateGfPerMm * 2.2)));
  const impactVelocityMs = Number((0.18 + (sw.totalTravel - sw.preTravel) * 0.045 + (effectiveBottom < 55 ? 0.03 : 0)).toFixed(3));
  const kineticEnergyMj = Number((0.5 * 0.0014 * impactVelocityMs * impactVelocityMs * 1000).toFixed(3));
  const rawR2 = sw.scrapedMetadata?.rawSpecFields?.['curve.linearityR2'];
  const linearityR2 = typeof rawR2 === 'number' ? rawR2 : calcLinearityR2(tactileDropGf >= 6 ? sorted.slice(peakIdx + 1) : sorted);
  const rawHyst = sw.scrapedMetadata?.rawSpecFields?.['curve.hysteresisGf'];
  const hysteresisGf = typeof rawHyst === 'number' ? rawHyst : null;

  return {
    preloadGf, actuationWorkMj, totalWorkMj, springRateGfPerMm, peakEarlyGf,
    tactileDropGf, tactileDropPct, bumpSpanMm, travelRatioPct, snapbackIndex,
    impactVelocityMs, kineticEnergyMj, linearityR2, hysteresisGf, slopeSeries,
  };
}
