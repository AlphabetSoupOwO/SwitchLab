import type { ForceCurvePoint, SwitchProfile } from '../types/switch';
import { computeLinearityR2, fitLinearSpringRate, getLinearTailSlice } from './curveLinearFit';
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
  // 4 gf excludes even shallow bump valleys from the linear tail fit (stricter 6 gf is used for CSV type classification in server/curveParser.ts).
  const hasBump = bump.dropGf >= 4;
  const peakEarlyGf = hasBump ? bump.peakGf : preloadGf;
  const tactileDropGf = bump.dropGf;
  const tactileDropPct = bump.dropPct;
  const bumpSpanMm = bump.bumpSpanMm;

  // Exclude final housing-contact bottom-out uptick when estimating spring rate k & R²
  const linearSegment = getLinearTailSlice(sorted, hasBump, bump.valleyIdx);
  const springRateGfPerMm = fitLinearSpringRate(linearSegment);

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
  const computedR2 = computeLinearityR2(linearSegment);
  // Prefer R² computed from the active unified linear-tail slice so older snapshots cannot mask housing-stop cleanup.
  const linearityR2 = linearSegment.length >= 4
    ? computedR2
    : typeof rawR2 === 'number' && rawR2 >= 0.65
      ? rawR2
      : computedR2;
  const rawHyst = sw.scrapedMetadata?.rawSpecFields?.['curve.hysteresisGf'];
  const hysteresisGf = typeof rawHyst === 'number' ? rawHyst : null;

  return {
    preloadGf, actuationWorkMj, totalWorkMj, springRateGfPerMm, peakEarlyGf,
    tactileDropGf, tactileDropPct, bumpSpanMm, travelRatioPct, snapbackIndex,
    impactVelocityMs, kineticEnergyMj, linearityR2, hysteresisGf, slopeSeries,
  };
}
