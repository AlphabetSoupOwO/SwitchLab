import { resolveOverkillMods } from '../data/advancedModCatalog';
import type { ModRackState, SwitchProfile } from '../types/switch';

export function estimateSpectrumCurve(sw: SwitchProfile, mods: ModRackState): number[] {
  const sig = sw.acousticSignature;
  const activeMods = mods.bypassed ? null : mods;
  const ov = activeMods ? resolveOverkillMods(activeMods) : null;
  const pe = activeMods ? activeMods.peFoam / 100 : 0;
  const lube = activeMods ? activeMods.lube205g0 / 100 : 0;
  const tape = activeMods ? activeMods.tapeMod : 0;

  const bands = [80, 140, 220, 340, 520, 800, 1200, 1800, 2400, 3600, 5200, 7500];
  return bands.map((hz) => {
    let db = 26;
    const bassDist = Math.abs(Math.log2(hz / sig.fundamentalHz));
    db += Math.max(0, 42 - bassDist * 18) * (0.6 + sig.thockBias * 0.45);
    const bodyDist = Math.abs(Math.log2(hz / sig.bottomOutHz));
    db += Math.max(0, 34 - bodyDist * 16);
    const clickDist = Math.abs(Math.log2(hz / sig.clickHz));
    db += Math.max(0, 38 - clickDist * 19) * sig.clickPresence;
    if (hz >= 3000) {
      db += sig.scratchFactor * 16 * (1 - lube * (ov ? ov.lube.scratchMult : 0.85));
    }
    if (ov && hz >= ov.tape.freqHz * 0.65 && hz <= ov.tape.freqHz * 1.65) db += tape * 5.0 * ov.tape.gainMult;
    if (hz >= 4200 && tape > 0) db -= tape * 2.4;
    if (ov && hz >= ov.foam.freqHz * 0.72 && hz <= ov.foam.freqHz * 1.42) db += pe * 15 * ov.foam.gainMult;
    if (hz >= 3200) db -= lube * 14 * (ov ? ov.lube.lpfMult : 1);
    if (activeMods?.plateMaterial === 'brass' && hz >= 2400) db += 9.5;
    if (activeMods?.plateMaterial === 'carbon-fiber' && hz >= 1800) db += 8;
    if ((activeMods?.plateMaterial === 'pom' || activeMods?.plateMaterial === 'pp') && hz <= 400) db += activeMods.plateMaterial === 'pp' ? 10.5 : 9;
    if (ov && activeMods && hz <= 240) db += ov.dampener.subBias * (0.35 + (activeMods.caseFoam / 100) * 0.65);
    return Math.max(10, Math.min(98, Math.round(db)));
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
