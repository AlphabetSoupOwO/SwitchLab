export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/** Parses #RGB or #RRGGBB hex strings into RGB channels; falls back to neutral slate. */
export function parseHexColor(hex: string): RgbColor {
  if (typeof hex !== 'string') return { r: 100, g: 116, b: 139 };
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return { r, g, b };
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return { r, g, b };
  }
  return { r: 100, g: 116, b: 139 };
}

/** Lightens (amount > 0) or darkens (amount < 0) a hex color toward white or black. */
export function shadeHexColor(hex: string, amount: number): string {
  const { r, g, b } = parseHexColor(hex);
  const t = Math.max(-1, Math.min(1, amount));
  const mix = (channel: number) =>
    t >= 0 ? clampByte(channel + (255 - channel) * t) : clampByte(channel * (1 + t));
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

/** Builds separated back-coil and front-coil SVG paths for realistic 3D helical spring depth. */
export function buildDualHelixPaths(
  centerX: number,
  topY: number,
  bottomY: number,
  halfWidth: number,
  coils = 7
): { back: string; front: string } {
  const safeCoils = Math.max(3, Math.round(coils));
  const span = Math.max(12, bottomY - topY);
  const step = span / safeCoils;
  const backSegs: string[] = [];
  const frontSegs: string[] = [];
  const lx = (centerX - halfWidth).toFixed(1);
  const rx = (centerX + halfWidth).toFixed(1);

  for (let i = 0; i < safeCoils; i += 1) {
    const y0 = bottomY - i * step;
    const yMid = y0 - step * 0.5;
    const y1 = y0 - step;
    backSegs.push(`M${lx} ${y0.toFixed(1)} L${rx} ${yMid.toFixed(1)}`);
    frontSegs.push(`M${rx} ${yMid.toFixed(1)} L${lx} ${y1.toFixed(1)}`);
  }

  return {
    back: backSegs.join(' '),
    front: frontSegs.join(' '),
  };
}

/** Generates subtle concentric acoustic ripple radii for tactile bumps, clicks, and impacts. */
export function getAcousticWaveMetrics(totalTravelMm: number, preTravelMm: number) {
  const safeTotal = Math.max(2.5, Math.min(5.0, Number.isFinite(totalTravelMm) ? totalTravelMm : 4.0));
  const safePre = Math.max(0.4, Math.min(safeTotal - 0.3, Number.isFinite(preTravelMm) ? preTravelMm : 2.0));
  return {
    safeTotal,
    safePre,
    actuationRatio: safePre / safeTotal,
    isLongPole: safeTotal <= 3.7,
  };
}
