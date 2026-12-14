import { resolveOverkillMods } from '../data/advancedModCatalog';
import type { ModRackState, StabTuning, SwitchProfile } from '../types/switch';
import { computeSampleModPitch } from './dspCoefficients';
import type { AcousticGraphNodes } from './dspGraph';
import { getProviderRigBias, triggerFilteredNoise, triggerPitchOsc, TYPING_BURST_PATTERN, type KeyRole } from './synthPrimitives';

export { getProviderRigBias, TYPING_BURST_PATTERN, type KeyRole };

function triggerStabNoise(ctx: AudioContext, nodes: AcousticGraphNodes, now: number, stabTuning: StabTuning, isUpstroke: boolean, rattleDamp: number) {
  if (stabTuning === 'rattle') {
    const t1 = now + (isUpstroke ? 0.008 : 0.048);
    triggerPitchOsc(ctx, nodes.inputBus, t1, 0.024, 'triangle', 3850, 2900, 0.38);
    triggerFilteredNoise(ctx, nodes, t1 + 0.004, 0.02, 'highpass', 4200, 2.4, 0.32);
    triggerPitchOsc(ctx, nodes.inputBus, t1 + 0.018, 0.02, 'sine', 4950, 4100, 0.24);
  } else if (stabTuning === 'factory') {
    const t1 = now + (isUpstroke ? 0.006 : 0.045);
    triggerFilteredNoise(ctx, nodes, t1, 0.014, 'bandpass', 2800, 1.8, 0.14 * (1 - rattleDamp * 0.65));
  } else if (!isUpstroke) {
    triggerPitchOsc(ctx, nodes.inputBus, now + 0.044, 0.022, 'sine', 145, 85, 0.18 * (1 - rattleDamp * 0.2));
  }
}

export function synthesizeDownstroke(
  ctx: AudioContext, nodes: AcousticGraphNodes, sw: SwitchProfile, mods: ModRackState,
  pitchMult: number, brightnessOffset: number, keyRole: KeyRole
) {
  const now = ctx.currentTime;
  const sig = sw.acousticSignature;
  const activeMods = mods.bypassed ? null : mods;
  const ov = activeMods ? resolveOverkillMods(activeMods) : null;
  const lubeFactor = activeMods ? activeMods.lube205g0 / 100 : 0;
  const filmFactor = activeMods?.switchFilm ? 1 : 0;
  const peFactor = activeMods ? activeMods.peFoam / 100 : 0;
  const modPitch = computeSampleModPitch(mods, sw);
  const isSilent = sw.type === 'silent';

  const scratchMult = ov ? ov.lube.scratchMult : 0.88;
  const scratchLevel = sig.scratchFactor * (1 - lubeFactor * scratchMult) * (isSilent ? 0.45 : 1);
  if (scratchLevel > 0.02) {
    triggerFilteredNoise(ctx, nodes, now, 0.026, 'bandpass', 3400 * brightnessOffset, 1.6, scratchLevel * 0.14, 0.008);
  }

  const actTime = now + (sw.preTravel / sw.totalTravel) * 0.026;
  if (sw.type === 'clicky' || sw.type === 'tactile') {
    const isClicky = sw.type === 'clicky';
    // Click bars keep sharp snap even when rails are lubed; tactile leaf softens gently only with thick grease
    const tactileDamp = isClicky ? 1 : Math.max(0.72, 1 - lubeFactor * (ov ? ov.lube.lpfMult : 0.8) * 0.28);
    triggerPitchOsc(
      ctx, nodes.inputBus, actTime, isClicky ? 0.022 : 0.014, isClicky ? 'triangle' : 'sine',
      sig.clickHz * pitchMult * brightnessOffset, sig.clickHz * 0.45 * pitchMult, (isClicky ? 0.56 : 0.24) * tactileDamp
    );
    if (isClicky) triggerFilteredNoise(ctx, nodes, actTime, 0.016, 'highpass', 2850 * brightnessOffset, 1, 0.5);
  }

  const botTime = now + 0.042;
  const filmDecay = ov && filmFactor ? ov.film.decayMult : filmFactor ? 0.82 : 1;
  const decaySec = Math.max(0.018, (sig.decayMs * filmDecay) / 1000);
  const startFreq = sig.fundamentalHz * pitchMult * modPitch * (1 + peFactor * 0.06);
  triggerPitchOsc(
    ctx, nodes.inputBus, botTime, decaySec + 0.014, 'triangle', startFreq * 1.45,
    Math.max(55, startFreq * 0.52), (isSilent ? 0.24 : 0.72) * (keyRole === 'space' ? 1.18 : 1)
  );
  const qBoost = ov && filmFactor ? 1.4 + ov.film.qBoost : filmFactor ? 2.2 : 1.4;
  const bottomSoft = ov ? ov.lube.bottomSoft : 1;
  triggerFilteredNoise(
    ctx, nodes, botTime, isSilent ? 0.012 : 0.028, 'bandpass',
    sig.bottomOutHz * pitchMult * modPitch * brightnessOffset,
    qBoost, (isSilent ? 0.09 : 0.58) * Math.max(0.55, 1 - lubeFactor * 0.22 * bottomSoft)
  );

  const springPingBonus = activeMods?.springSwapWeight ? 0.14 : 0;
  const oilDamp = ov ? 1 - ov.springOil.pingDamp : 1;
  const fbMult = ov ? ov.forceBreakPingMult : 1;
  const pingAmp = (sig.pingFactor + springPingBonus) * (1 - lubeFactor * 0.85) * oilDamp * fbMult * (filmFactor ? 0.45 : 1);
  if (pingAmp > 0.04 && !isSilent) {
    triggerPitchOsc(ctx, nodes.inputBus, botTime + 0.004, 0.086, 'sine', 2280 * pitchMult, 2280 * pitchMult, pingAmp * 0.09);
  }

  if (keyRole === 'space' || keyRole === 'modifier') {
    triggerStabNoise(ctx, nodes, now, activeMods ? activeMods.stabTuning : 'factory', false, ov ? ov.stabDetail.rattleDamp : 0);
  }
}

export function synthesizeUpstroke(
  ctx: AudioContext, nodes: AcousticGraphNodes, sw: SwitchProfile, mods: ModRackState,
  pitchMult: number, brightnessOffset: number, keyRole: KeyRole = 'alpha'
) {
  const now = ctx.currentTime;
  const sig = sw.acousticSignature;
  const activeMods = mods.bypassed ? null : mods;
  const ov = activeMods ? resolveOverkillMods(activeMods) : null;
  const lubeFactor = activeMods ? activeMods.lube205g0 / 100 : 0;
  const filmFactor = activeMods?.switchFilm ? 1 : 0;
  const springRatio = activeMods?.springSwapWeight ? activeMods.springSwapWeight / sw.bottomOutForce : 1;
  const preloadShift = ov ? 1 + ov.springArch.preloadBias * 0.008 : 1;
  const springPitchShift = Math.pow(springRatio, 0.14) * (ov ? ov.springArch.upPitchMult : 1) * preloadShift;
  const isSilent = sw.type === 'silent';

  triggerPitchOsc(
    ctx, nodes.inputBus, now, 0.02, 'sine', sig.topOutHz * 0.52 * pitchMult * springPitchShift,
    Math.max(120, sig.topOutHz * 0.25 * pitchMult), isSilent ? 0.08 : 0.28 * (1 - lubeFactor * 0.25)
  );
  triggerFilteredNoise(
    ctx, nodes, now, isSilent ? 0.01 : 0.022, 'bandpass',
    sig.topOutHz * pitchMult * springPitchShift * brightnessOffset,
    filmFactor ? 2.4 : 1.5, isSilent ? 0.06 : 0.34 * (1 - lubeFactor * 0.3)
  );

  if (keyRole === 'space' || keyRole === 'modifier') {
    triggerStabNoise(ctx, nodes, now, activeMods ? activeMods.stabTuning : 'factory', true, ov ? ov.stabDetail.rattleDamp : 0);
  }
}
