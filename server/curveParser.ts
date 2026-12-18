import type { ForceCurvePoint, SwitchType } from '../src/types/switch.ts';
import {
  downsamplePreservingLandmarks,
  findTactileBumpMetrics,
  splitAndCleanStroke,
} from '../src/utils/curveSanitizer.ts';

export interface ParsedCurveResult {
  points: ForceCurvePoint[];
  hysteresisGf?: number;
}

function computeLinearityR2(pts: ForceCurvePoint[]): number {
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
  const r = num / Math.sqrt(dx2 * dy2);
  return Number(Math.max(0, Math.min(1, r * r)).toFixed(3));
}

function computeLinearSpringRate(pts: ForceCurvePoint[]): number {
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

export function extractCurveMetrics(
  points: ForceCurvePoint[],
  fallbackType: SwitchType,
  hysteresisGf?: number
) {
  const { downstroke } = splitAndCleanStroke(points);
  const cleanPts = downstroke.length >= 6 ? downstroke : points;
  if (cleanPts.length < 6) return null;

  const maxMm = cleanPts[cleanPts.length - 1].mm;
  const endGf = cleanPts[cleanPts.length - 1].gf;
  // Ignore near-zero contact noise at 0.00-0.08mm when reading preload
  const preloadPt = cleanPts.find((p) => p.mm >= 0.08 && p.gf >= 12) || cleanPts[0];
  const preloadGf = preloadPt?.gf ?? 28;

  const bump = findTactileBumpMetrics(cleanPts, maxMm);
  const hasBump = bump.peakIdx > 0 && bump.dropGf >= 6;
  const detectedType: SwitchType = fallbackType === 'silent' || fallbackType === 'clicky'
    ? fallbackType
    : hasBump
      ? 'tactile'
      : fallbackType;

  // Tactile actuation sits on the downslope between bump peak and valley, not at the peak crest
  const inferredPreTravel = hasBump
    ? bump.peakMm + (bump.valleyMm - bump.peakMm) * 0.55
    : maxMm * 0.5;
  const preTravel = Number(Math.max(1.1, Math.min(2.8, inferredPreTravel)).toFixed(1));
  const actPoint = cleanPts.find((p) => p.mm >= preTravel) || cleanPts[Math.floor(cleanPts.length * 0.5)];

  const tailStartIdx = hasBump ? Math.min(cleanPts.length - 3, bump.valleyIdx) : 1;
  const tailSlice = cleanPts.slice(tailStartIdx, Math.max(tailStartIdx + 3, cleanPts.length - 1));
  const linearSlice = tailSlice.length >= 3 ? tailSlice : cleanPts;
  const springRateGfPerMm = computeLinearSpringRate(linearSlice);
  const linearityR2 = computeLinearityR2(linearSlice);

  return {
    type: detectedType,
    actuationForce: Math.max(25, Math.min(105, Math.round(actPoint.gf))),
    bottomOutForce: Math.max(28, Math.min(125, Math.round(endGf))),
    preTravel,
    totalTravel: Number(Math.max(2.5, Math.min(4.4, maxMm)).toFixed(1)),
    preloadGf,
    springRateGfPerMm,
    tactileDropGf: bump.dropGf,
    tactileDropPct: bump.dropPct,
    linearityR2,
    hysteresisGf,
  };
}

export function parseForceCsvWithMeta(csvText: string): ParsedCurveResult {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(0, 10_000);
  const rawDown: ForceCurvePoint[] = [];
  const rawUp: ForceCurvePoint[] = [];

  const headerIdx = lines.findIndex((l) => l.includes(',') && /force/i.test(l) && /displacement/i.test(l));
  const isTgRaw = headerIdx >= 0 && /no\./i.test(lines[headerIdx]);
  const isSdbCsv = headerIdx >= 0 && /^displacement\s*,\s*force/i.test(lines[headerIdx]);
  const startIdx = headerIdx >= 0 ? headerIdx + 1 : 0;

  let maxSeenMm = 0;
  let passedApex = false;

  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(',').map((p) => p.trim());
    let mm = NaN;
    let gf = NaN;
    let isExplicitUp = false;

    if (isTgRaw && cols.length >= 4) {
      gf = Number(cols[1]);
      mm = Number(cols[3]);
    } else if (isSdbCsv && cols.length >= 2) {
      isExplicitUp = Boolean(cols[2] && cols[2].toLowerCase() === 'up');
      mm = Number(cols[0]);
      gf = Number(cols[1]);
    } else if (cols.length >= 2) {
      const a = Number(cols[0]);
      const b = Number(cols[1]);
      if (Number.isFinite(a) && Number.isFinite(b) && a >= 0 && a <= 4.6) {
        mm = a;
        gf = b;
      }
    }

    if (!Number.isFinite(mm) || !Number.isFinite(gf) || mm < 0 || mm > 4.4 || gf <= 0 || gf > 140) continue;
    const pt = { mm: Number(mm.toFixed(2)), gf: Math.round(gf) };

    if (isExplicitUp) {
      rawUp.push(pt);
    } else if (!passedApex) {
      if (rawDown.length >= 4 && maxSeenMm >= 1.8 && mm < maxSeenMm - 0.08) {
        passedApex = true;
        rawUp.push(pt);
      } else if (rawDown.length === 0 || mm >= rawDown[rawDown.length - 1].mm - 0.02) {
        rawDown.push(pt);
        if (mm > maxSeenMm) maxSeenMm = mm;
      }
    } else {
      rawUp.push(pt);
    }
  }

  const { downstroke } = splitAndCleanStroke(rawDown);
  if (downstroke.length < 6) return { points: [] };

  let hysteresisGf: number | undefined;
  if (rawUp.length >= 6) {
    let diffSum = 0;
    let matches = 0;
    const maxMm = downstroke[downstroke.length - 1].mm;
    for (const dp of downstroke) {
      if (dp.mm < 0.4 || dp.mm > maxMm - 0.3) continue;
      const closest = rawUp.reduce((best, up) => (Math.abs(up.mm - dp.mm) < Math.abs(best.mm - dp.mm) ? up : best), rawUp[0]);
      if (Math.abs(closest.mm - dp.mm) <= 0.15) {
        diffSum += Math.max(0, dp.gf - closest.gf);
        matches += 1;
      }
    }
    if (matches >= 3) hysteresisGf = Number((diffSum / matches).toFixed(1));
  }

  return {
    points: downsamplePreservingLandmarks(downstroke, 20),
    hysteresisGf,
  };
}

export function parseForceCsv(csvText: string): ForceCurvePoint[] {
  return parseForceCsvWithMeta(csvText).points;
}
