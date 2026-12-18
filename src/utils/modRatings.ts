import { resolveOverkillMods } from '../data/advancedModCatalog';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { computeDerivedRatings } from './switchProfiler';

const PLATE_DELTAS: Record<ModRackState['plateMaterial'], { warmth: number; crispness: number; control: number; quietness: number }> = {
  pp: { warmth: 8, crispness: -6, control: -2, quietness: 4 },
  pom: { warmth: 7, crispness: -4, control: -1, quietness: 3 },
  polycarbonate: { warmth: 4, crispness: -2, control: 0, quietness: 2 },
  fr4: { warmth: 1, crispness: 1, control: 2, quietness: 0 },
  aluminum: { warmth: -2, crispness: 4, control: 3, quietness: -1 },
  'carbon-fiber': { warmth: -4, crispness: 6, control: 3, quietness: -3 },
  brass: { warmth: -6, crispness: 8, control: 4, quietness: -5 },
};

const KEYCAP_DELTAS: Record<ModRackState['keycapProfile'], { warmth: number; crispness: number }> = {
  'pbt-mt3': { warmth: 6, crispness: -3 },
  'abs-sa': { warmth: 5, crispness: -2 },
  'pbt-cherry': { warmth: 1, crispness: 0 },
  'pom-oem': { warmth: -2, crispness: 4 },
  'abs-cherry': { warmth: -3, crispness: 5 },
};

const MOUNT_DELTAS: Record<NonNullable<ModRackState['mountStyle']>, { warmth: number; crispness: number; control: number; quietness: number; speed: number }> = {
  gasket: { warmth: 4, crispness: -2, control: 0, quietness: 4, speed: -1 },
  'o-ring': { warmth: 3, crispness: 0, control: 2, quietness: 3, speed: 0 },
  top: { warmth: -1, crispness: 3, control: 3, quietness: -1, speed: 2 },
  tray: { warmth: -3, crispness: 4, control: 1, quietness: -4, speed: 1 },
};

const clampRating = (val: number, min = 10, max = 100) => Math.max(min, Math.min(max, Math.round(val)));

/** Returns 6-axis [Warmth, Crispness, Smoothness, Control, Quietness, Speed] reflecting full ModRackState. */
export function computeModdedRatingsVector(sw: SwitchProfile, mods: ModRackState): [number, number, number, number, number, number] {
  const r = sw.ratings?.quietness !== undefined ? sw.ratings : computeDerivedRatings(sw);
  if (mods.bypassed) {
    return [r.warmth, r.crispness, r.smoothness, r.control, r.quietness ?? 65, r.speed ?? 72];
  }

  const ov = resolveOverkillMods(mods);
  const plate = PLATE_DELTAS[mods.plateMaterial] || PLATE_DELTAS.aluminum;
  const keycap = KEYCAP_DELTAS[mods.keycapProfile] || KEYCAP_DELTAS['pbt-cherry'];
  const mount = MOUNT_DELTAS[mods.mountStyle || 'top'];

  const pe = mods.peFoam / 100;
  const lube = mods.lube205g0 / 100;
  const caseF = mods.caseFoam / 100;
  const dampFactor = 1 - ov.dampener.wetMult;

  const springWeight = mods.springSwapWeight ?? sw.bottomOutForce;
  const springCtrlShift = mods.springSwapWeight ? (Math.abs(sw.bottomOutForce - 60) - Math.abs(springWeight - 60)) * 0.4 : 0;
  const springSpeedShift = mods.springSwapWeight ? (sw.bottomOutForce - springWeight) * 0.42 : 0;
  const stageCtrl = mods.springArchitecture?.includes('stage') ? 3 : 0;
  const stageSpeed = mods.springArchitecture === 'triple-stage-22mm' ? 5 : mods.springArchitecture === 'dual-stage-18mm' ? 3 : 0;

  const warmth = clampRating(
    r.warmth + plate.warmth + keycap.warmth + mount.warmth + pe * 4 * ov.foam.gainMult + mods.tapeMod * 2.2 * ov.tape.gainMult + lube * 2.5 + ov.dampener.subBias * 0.65
  );
  const crispness = clampRating(
    r.crispness + plate.crispness + keycap.crispness + mount.crispness + pe * 3.5 * ov.foam.gainMult - lube * 5.5 * ov.lube.lpfMult - mods.tapeMod * 2.0 + (mods.switchFilm ? 1.5 : 0)
  );
  const smoothness = clampRating(
    r.smoothness + lube * 12 * ov.lube.scratchMult + (mods.switchFilm ? 3 : 0) + ov.springOil.pingDamp * 3 - (mods.stabTuning === 'rattle' ? 4 : 0)
  );
  const control = clampRating(
    r.control + plate.control + mount.control + (mods.switchFilm ? 4 : 0) + springCtrlShift + stageCtrl + (mods.stabTuning === 'tuned' ? 2 : 0)
  );
  const quietness = clampRating(
    (r.quietness ?? 65) + plate.quietness + mount.quietness + (caseF - 0.35) * 8 + dampFactor * 6 + lube * 4 + (mods.forceBreakMod ? 3 : 0) + (mods.switchFilm ? 2 : 0) - pe * 5 - mods.tapeMod * 1.5
  );
  const speed = clampRating(
    (r.speed ?? 72) + mount.speed + springSpeedShift + stageSpeed + (mods.switchFilm ? 1 : 0),
    15,
    100
  );

  return [warmth, crispness, smoothness, control, quietness, speed];
}
