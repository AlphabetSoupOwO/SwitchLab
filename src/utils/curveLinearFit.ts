import type { ForceCurvePoint } from '../types/switch.ts';

/**
 * Computes OLS R² goodness-of-fit for a force-displacement segment.
 * Returns 0.98 when fewer than 4 points or zero variance exist.
 */
export function computeLinearityR2(pts: ForceCurvePoint[]): number {
  if (pts.length < 4) return 0.98;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.mm, 0) / n;
  const my = pts.reduce((s, p) => s + p.gf, 0) / n;
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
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

/**
 * Fits an ordinary least-squares spring rate (gf/mm) clamped to [1, 35].
 * Falls back to 8 gf/mm when fewer than 3 points or insufficient travel span exist.
 */
export function fitLinearSpringRate(pts: ForceCurvePoint[]): number {
  if (pts.length < 3) return 8;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.mm, 0) / n;
  const my = pts.reduce((s, p) => s + p.gf, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = pts[i].mm - mx;
    num += dx * (pts[i].gf - my);
    den += dx * dx;
  }
  if (den <= 0.05) return 8;
  return Number(Math.max(1, Math.min(35, num / den)).toFixed(2));
}

/**
 * Extracts the linear post-bump tail slice while excluding a terminal
 * bottom-out housing-contact uptick (>=8 gf jump exceeding 2.1× prior delta).
 * Shared by server CSV extraction and client mechanical calculus to prevent drift.
 */
export function getLinearTailSlice(
  points: ForceCurvePoint[],
  hasBump: boolean,
  valleyIdx: number
): ForceCurvePoint[] {
  const n = points.length;
  if (n < 3) return points;
  const lastIdx = n - 1;
  const hasTerminalContactUptick =
    n >= 5 &&
    points[lastIdx].gf - points[lastIdx - 1].gf >= 8 &&
    points[lastIdx].gf - points[lastIdx - 1].gf >
      Math.max(6, (points[lastIdx - 1].gf - points[lastIdx - 2].gf) * 2.1);
  const linearEndIdx = hasTerminalContactUptick ? lastIdx : n;
  const startBase = hasBump
    ? Math.min(linearEndIdx - 3, valleyIdx)
    : points[0]?.gf < 12
      ? 1
      : 0;
  const linearStartIdx = Math.max(0, startBase);
  const slice = points.slice(linearStartIdx, Math.max(linearStartIdx + 3, linearEndIdx));
  return slice.length >= 3 ? slice : points;
}
