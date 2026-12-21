import type { ForceCurvePoint } from '../types/switch';

export interface SplitStrokeResult {
  downstroke: ForceCurvePoint[];
  upstroke: ForceCurvePoint[];
}

export interface TactileBumpMetrics {
  peakIdx: number;
  peakMm: number;
  peakGf: number;
  valleyIdx: number;
  valleyMm: number;
  valleyGf: number;
  dropGf: number;
  dropPct: number;
  bumpSpanMm: number;
}

/**
 * Splits a raw or mixed force curve into monotonic downstroke and upstroke sequences,
 * trimming terminal load-cell housing-wall crush spikes (mm >= 2.3 and either
 * gf > 102 with >= +18 gf jump, or >= +24 gf jump with >= 75 gf/mm slope).
 */
export function splitAndCleanStroke(points: ForceCurvePoint[]): SplitStrokeResult {
  if (!Array.isArray(points) || points.length === 0) {
    return { downstroke: [], upstroke: [] };
  }

  const downstroke: ForceCurvePoint[] = [];
  const upstroke: ForceCurvePoint[] = [];
  let maxMm = -Infinity;
  let turnedAround = false;

  for (const pt of points) {
    if (!Number.isFinite(pt.mm) || !Number.isFinite(pt.gf)) continue;
    if (!turnedAround) {
      if (downstroke.length >= 4 && maxMm >= 1.8 && pt.mm < maxMm - 0.08) {
        turnedAround = true;
        upstroke.push(pt);
      } else {
        if (pt.mm >= (downstroke[downstroke.length - 1]?.mm ?? -Infinity) - 0.02) {
          downstroke.push(pt);
          if (pt.mm > maxMm) maxMm = pt.mm;
        }
      }
    } else {
      upstroke.push(pt);
    }
  }

  // Trim extreme terminal housing-wall crush spikes (load-cell slamming into plastic bottom housing)
  while (downstroke.length >= 6) {
    const last = downstroke[downstroke.length - 1];
    const prev = downstroke[downstroke.length - 2];
    const dx = Math.max(0.03, last.mm - prev.mm);
    const jump = last.gf - prev.gf;
    const slope = jump / dx;
    if (last.mm >= 2.3 && ((last.gf > 102 && jump >= 18) || (jump >= 24 && slope >= 75))) {
      downstroke.pop();
    } else {
      break;
    }
  }

  return { downstroke, upstroke };
}

export function sanitizeDownstrokeCurve(points: ForceCurvePoint[]): ForceCurvePoint[] {
  return splitAndCleanStroke(points).downstroke;
}

/**
 * Finds the true tactile/click bump by maximizing (localPeak - subsequentLocalMin)
 * inside the early-to-mid travel window, so heavy springs finishing higher than the
 * bump peak never mask the tactile drop.
 */
export function findTactileBumpMetrics(downPoints: ForceCurvePoint[], totalTravel: number): TactileBumpMetrics {
  const n = downPoints.length;
  if (n < 4) {
    const p0 = downPoints[0] ?? { mm: 0, gf: 30 };
    return { peakIdx: 0, peakMm: p0.mm, peakGf: p0.gf, valleyIdx: 0, valleyMm: p0.mm, valleyGf: p0.gf, dropGf: 0, dropPct: 0, bumpSpanMm: 0 };
  }

  const windowMaxMm = totalTravel * 0.78;
  let bestDrop = 0;
  let bestPeakIdx = 0;
  let bestValleyIdx = 0;

  for (let i = 1; i < n - 2; i++) {
    const p = downPoints[i];
    if (p.mm < 0.15 || p.mm > windowMaxMm) continue;
    // Check if p is a local peak (or flat top)
    if (p.gf < downPoints[i - 1].gf) continue;
    let localMinGf = p.gf;
    let localMinIdx = i;
    for (let j = i + 1; j < n - 1; j++) {
      if (downPoints[j].mm > totalTravel * 0.92) break;
      if (downPoints[j].gf < localMinGf) {
        localMinGf = downPoints[j].gf;
        localMinIdx = j;
      }
      // Stop searching once force climbs significantly above the peak again
      if (downPoints[j].gf > p.gf + 6 && localMinIdx > i) break;
    }
    const drop = p.gf - localMinGf;
    if (drop > bestDrop) {
      bestDrop = drop;
      bestPeakIdx = i;
      bestValleyIdx = localMinIdx;
    }
  }

  const peakPt = downPoints[bestPeakIdx];
  const valleyPt = downPoints[bestValleyIdx];
  const dropGf = Math.max(0, Math.round(bestDrop));
  const dropPct = peakPt.gf > 0 ? Math.round((dropGf / peakPt.gf) * 100) : 0;
  // 4 gf keeps shallow tactile/click landmarks & tail-slice exclusion sensitive;
  // server/curveParser.ts intentionally requires >= 6 gf before classifying a CSV as tactile.
  const bumpSpanMm = dropGf >= 4 ? Number(Math.max(0.2, valleyPt.mm - peakPt.mm).toFixed(2)) : 0;

  return {
    peakIdx: bestPeakIdx,
    peakMm: peakPt.mm,
    peakGf: peakPt.gf,
    valleyIdx: bestValleyIdx,
    valleyMm: valleyPt.mm,
    valleyGf: valleyPt.gf,
    dropGf,
    dropPct,
    bumpSpanMm,
  };
}

/**
 * Downsamples a downstroke curve to <= maxPoints while preserving start, end,
 * and the tactile bump peak/valley landmarks.
 */
export function downsamplePreservingLandmarks(points: ForceCurvePoint[], maxPoints = 20): ForceCurvePoint[] {
  if (points.length <= maxPoints) return points;
  const maxMm = points[points.length - 1].mm;
  const bump = findTactileBumpMetrics(points, maxMm);
  const mustKeep = new Set<number>([0, points.length - 1]);
  if (bump.dropGf >= 4) {
    mustKeep.add(bump.peakIdx);
    mustKeep.add(bump.valleyIdx);
  }
  const step = (points.length - 1) / (maxPoints - 1);
  for (let k = 0; k < maxPoints; k++) {
    mustKeep.add(Math.round(k * step));
  }
  const indices = Array.from(mustKeep).sort((a, b) => a - b);
  // If landmarks pushed us slightly over maxPoints, trim closest interior non-landmark indices
  while (indices.length > maxPoints) {
    let dropAt = 1;
    let minGap = Infinity;
    for (let i = 1; i < indices.length - 1; i++) {
      const idx = indices[i];
      if (bump.dropGf >= 4 && (idx === bump.peakIdx || idx === bump.valleyIdx)) continue;
      const gap = indices[i + 1] - indices[i - 1];
      if (gap < minGap) { minGap = gap; dropAt = i; }
    }
    indices.splice(dropAt, 1);
  }
  return indices.map((idx) => points[idx]);
}
