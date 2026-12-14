import type { ForceCurvePoint, SwitchType } from '../src/types/switch.ts';

export interface ParsedCurveResult {
  points: ForceCurvePoint[];
  hysteresisGf?: number;
}

function computeLinearityR2(pts: ForceCurvePoint[]): number {
  if (pts.length < 4) return 0.98;
  const xs = pts.map((p) => p.mm);
  const ys = pts.map((p) => p.gf);
  const n = pts.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx2 = 0, dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  if (dx2 <= 0 || dy2 <= 0) return 0.98;
  const r = num / Math.sqrt(dx2 * dy2);
  return Number(Math.max(0, Math.min(1, r * r)).toFixed(3));
}

export function extractCurveMetrics(
  points: ForceCurvePoint[],
  fallbackType: SwitchType,
  hysteresisGf?: number
) {
  if (points.length < 6) return null;
  const maxMm = points[points.length - 1].mm;
  const endGf = points[points.length - 1].gf;
  const preloadGf = points[0]?.gf ?? 28;
  let peakEarly = 0;
  let peakIdx = 0;
  for (let i = 0; i < points.length - 2; i++) {
    if (points[i].mm <= maxMm * 0.72 && points[i].gf > peakEarly) {
      peakEarly = points[i].gf;
      peakIdx = i;
    }
  }
  const minAfterPeak = points.slice(peakIdx, points.length - 1).reduce((m, p) => Math.min(m, p.gf), peakEarly);
  const tactileDropGf = Math.max(0, Math.round(peakEarly - minAfterPeak));
  const tactileDropPct = peakEarly > 0 ? Math.round((tactileDropGf / peakEarly) * 100) : 0;
  const hasBump = peakIdx > 0 && tactileDropGf >= 6;
  const detectedType: SwitchType = fallbackType === 'silent' || fallbackType === 'clicky' ? fallbackType : hasBump ? 'tactile' : fallbackType;
  const preTravel = Number(Math.max(1.1, Math.min(2.8, hasBump ? points[peakIdx].mm : maxMm * 0.5)).toFixed(1));
  const actPoint = points.find((p) => p.mm >= preTravel) || points[Math.floor(points.length * 0.5)];
  const springRateGfPerMm = Number(((endGf - preloadGf) / Math.max(0.5, maxMm - (points[0]?.mm ?? 0))).toFixed(2));
  const linearityR2 = computeLinearityR2(points.slice(hasBump ? peakIdx + 1 : 0));

  return {
    type: detectedType,
    actuationForce: Math.max(28, Math.min(105, Math.round(actPoint.gf))),
    bottomOutForce: Math.max(32, Math.min(125, Math.round(endGf))),
    preTravel,
    totalTravel: Number(Math.max(2.6, Math.min(4.4, maxMm)).toFixed(1)),
    preloadGf,
    springRateGfPerMm,
    tactileDropGf,
    tactileDropPct,
    linearityR2,
    hysteresisGf,
  };
}

export function parseForceCsvWithMeta(csvText: string): ParsedCurveResult {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const downPoints: ForceCurvePoint[] = [];
  const upPoints: ForceCurvePoint[] = [];

  const headerIdx = lines.findIndex((l) => /force/i.test(l) && /displacement/i.test(l));
  const isTgRaw = headerIdx >= 0 && /no\./i.test(lines[headerIdx]);
  const isSdbCsv = headerIdx >= 0 && /^displacement\s*,\s*force/i.test(lines[headerIdx]);
  const startIdx = headerIdx >= 0 ? headerIdx + 1 : 0;

  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(',').map((p) => p.trim());
    let mm = NaN;
    let gf = NaN;
    let isUp = false;

    if (isTgRaw && cols.length >= 4) {
      gf = Number(cols[1]);
      mm = Number(cols[3]);
    } else if (isSdbCsv && cols.length >= 2) {
      isUp = Boolean(cols[2] && cols[2].toLowerCase() === 'up');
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

    if (Number.isFinite(mm) && Number.isFinite(gf) && mm >= 0 && mm <= 4.4 && gf > 0 && gf <= 140) {
      const pt = { mm: Number(mm.toFixed(2)), gf: Math.round(gf) };
      if (isUp) upPoints.push(pt);
      else if (downPoints.length === 0 || mm >= downPoints[downPoints.length - 1].mm - 0.02) downPoints.push(pt);
    }
  }
  if (downPoints.length < 6) return { points: [] };

  let hysteresisGf: number | undefined;
  if (upPoints.length >= 6) {
    let diffSum = 0;
    let matches = 0;
    for (const dp of downPoints) {
      if (dp.mm < 0.4 || dp.mm > downPoints[downPoints.length - 1].mm - 0.3) continue;
      const closest = upPoints.reduce((best, up) => (Math.abs(up.mm - dp.mm) < Math.abs(best.mm - dp.mm) ? up : best), upPoints[0]);
      if (Math.abs(closest.mm - dp.mm) <= 0.15) {
        diffSum += Math.max(0, dp.gf - closest.gf);
        matches += 1;
      }
    }
    if (matches >= 3) hysteresisGf = Number((diffSum / matches).toFixed(1));
  }

  const step = Math.max(1, Math.floor(downPoints.length / 18));
  return { points: downPoints.filter((_, idx) => idx % step === 0).slice(0, 20), hysteresisGf };
}

export function parseForceCsv(csvText: string): ForceCurvePoint[] {
  return parseForceCsvWithMeta(csvText).points;
}
