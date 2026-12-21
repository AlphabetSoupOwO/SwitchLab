import { resolveOverkillMods } from '../data/advancedModCatalog';
import type { ModRackState, SwitchProfile } from '../types/switch';

export const PLATE_FILTER_MAP: Record<ModRackState['plateMaterial'], readonly [number, number, number]> = {
  polycarbonate: [380, 1.3, 3.4],
  pom: [240, 1.2, 4.4],
  pp: [195, 1.1, 4.9],
  fr4: [920, 1.4, 2.0],
  aluminum: [1850, 1.5, 2.4],
  'carbon-fiber': [2550, 1.6, 3.6],
  brass: [3400, 1.8, 4.8],
};

export const KEYCAP_FILTER_MAP: Record<ModRackState['keycapProfile'], readonly [number, number, number, number]> = {
  // [freqHz, Q, gainDb, acousticMassPitchMult]
  'abs-sa': [320, 1.8, 4.0, 0.94],
  'pbt-mt3': [285, 1.7, 4.4, 0.93],
  'pom-oem': [1450, 1.5, 2.5, 1.02],
  'pbt-cherry': [1100, 1.0, 0.8, 1.0],
  'abs-cherry': [1620, 1.3, 2.2, 1.04],
};

export const MOUNT_FILTER_MAP: Record<NonNullable<ModRackState['mountStyle']>, readonly [number, number, number, number]> = {
  // [freqHz, Q, gainDb, wetBias]
  gasket: [280, 0.9, 2.5, -0.05],
  'o-ring': [340, 1.1, 2.9, -0.03],
  top: [1420, 1.2, 2.0, 0.02],
  tray: [2150, 1.7, 3.4, 0.14],
};

export function computeSampleModPitch(mods: ModRackState, sw: Pick<SwitchProfile, 'bottomOutForce'>): number {
  if (mods.bypassed) return 1.0;
  const capPitch = (KEYCAP_FILTER_MAP[mods.keycapProfile] || KEYCAP_FILTER_MAP['pbt-cherry'])[3];
  const springRatio = mods.springSwapWeight ? mods.springSwapWeight / Math.max(30, sw.bottomOutForce) : 1.0;
  const springPitch = Math.pow(Math.max(0.5, Math.min(2.0, springRatio)), -0.08);
  const pePitch = 1 + (mods.peFoam / 100) * 0.025;
  return Math.max(0.82, Math.min(1.18, capPitch * springPitch * pePitch));
}

export function computeDspFilterTargets(mods: ModRackState) {
  const ov = resolveOverkillMods(mods);
  const [plateHz, plateQ, plateDb] = PLATE_FILTER_MAP[mods.plateMaterial] || PLATE_FILTER_MAP.aluminum;
  const [keycapHz, keycapQ, keycapDb] = KEYCAP_FILTER_MAP[mods.keycapProfile] || KEYCAP_FILTER_MAP['pbt-cherry'];
  const [mountHz, mountQ, mountDb, wetBias] = MOUNT_FILTER_MAP[mods.mountStyle || 'top'];

  const tapeCutOffset = mods.tapeMod * 950;
  const lubeLpfHz = mods.bypassed
    ? 18000
    : Math.max(3200, Math.round(14200 - (mods.lube205g0 / 100) * 9200 * ov.lube.lpfMult - tapeCutOffset));

  const tapePeakDb = mods.bypassed ? 0 : Number((mods.tapeMod * 2.5 * ov.tape.gainMult).toFixed(1));
  const peFoamPeakDb = mods.bypassed ? 0 : Number(Math.min(8.5, (mods.peFoam / 100) * 8.6 * ov.foam.gainMult).toFixed(1));
  const caseSubDb = mods.bypassed ? 0 : Number((ov.dampener.subBias * (0.35 + (mods.caseFoam / 100) * 0.65)).toFixed(1));

  const hollow = 1 - mods.caseFoam / 100;
  const forceBreakMult = mods.forceBreakMod ? 0.62 : 1.0;
  const rawWet = mods.bypassed
    ? 0
    : Math.max(0.015, (0.04 + hollow * 0.34 + wetBias) * ov.dampener.wetMult * forceBreakMult);
  const wetGain = mods.bypassed ? 0 : Number(Math.min(0.45, rawWet).toFixed(3));
  const dryGain = mods.bypassed ? 1.0 : Number(Math.max(0.55, 1 - wetGain).toFixed(3));

  return {
    ov,
    lubeLpfHz,
    tapeHz: ov.tape.freqHz,
    tapePeakDb,
    peFoamHz: ov.foam.freqHz,
    peFoamQ: ov.foam.q,
    peFoamPeakDb,
    plateHz,
    plateQ,
    plateDb: mods.bypassed ? 0 : plateDb,
    keycapHz,
    keycapQ,
    keycapDb: mods.bypassed ? 0 : keycapDb,
    mountHz,
    mountQ,
    mountDb: mods.bypassed ? 0 : mountDb,
    caseSubDb,
    dryGain,
    wetGain,
  };
}
