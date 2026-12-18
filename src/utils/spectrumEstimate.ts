import { computeAcousticSourceAtFreq, computeDspChainDbAtFreq } from '../audio/biquadResponse';
import type { ModRackState, SwitchProfile } from '../types/switch';

export function estimateSpectrumCurve(sw: SwitchProfile, mods: ModRackState): number[] {
  const bands = [80, 140, 220, 340, 520, 800, 1200, 1800, 2400, 3600, 5200, 7500];
  return bands.map((hz) => {
    const src = computeAcousticSourceAtFreq(sw, mods, hz);
    const eqDb = computeDspChainDbAtFreq(mods, hz);
    return Math.max(10, Math.min(98, Math.round(src + eqDb * 1.65)));
  });
}

export function buildSpectrumPath(vals: number[], w: number, h: number): string {
  const padX = 24;
  const padY = 16;
  const stepX = (w - padX * 2) / (vals.length - 1);
  return vals
    .map((v, i) => {
      const x = padX + i * stepX;
      const y = h - padY - (v / 100) * (h - padY * 2);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}
