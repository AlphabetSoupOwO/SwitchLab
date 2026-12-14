import type { ModRackState, ProviderSample, SwitchProfile } from '../types/switch';
import { computeDspFilterTargets, computeSampleModPitch } from './dspCoefficients';
import type { AcousticGraphNodes } from './dspGraph';
import { getProviderRigBias, triggerFilteredNoise, triggerPitchOsc, type KeyRole } from './synthPrimitives';

function createPadToneBus(ctx: AudioContext, nodes: AcousticGraphNodes, mods: ModRackState, gainScale = 1): GainNode {
  const padInput = ctx.createGain();
  const lpf = ctx.createBiquadFilter();
  const plate = ctx.createBiquadFilter();
  const pe = ctx.createBiquadFilter();
  const sub = ctx.createBiquadFilter();
  const out = ctx.createGain();

  const t = computeDspFilterTargets(mods);
  lpf.type = 'lowpass';
  lpf.frequency.value = t.lubeLpfHz;
  lpf.Q.value = mods.bypassed ? 0.5 : 0.65;

  plate.type = 'peaking';
  plate.frequency.value = t.plateHz;
  plate.Q.value = t.plateQ;
  plate.gain.value = t.plateDb;

  pe.type = 'peaking';
  pe.frequency.value = t.peFoamHz;
  pe.Q.value = t.peFoamQ;
  pe.gain.value = t.peFoamPeakDb;

  sub.type = 'lowshelf';
  sub.frequency.value = 185;
  sub.gain.value = t.caseSubDb;

  out.gain.value = 0.95 * gainScale;
  padInput.connect(lpf).connect(plate).connect(pe).connect(sub).connect(out).connect(nodes.compressor);
  return padInput;
}

export function triggerPolyphonicPadHit(
  ctx: AudioContext,
  nodes: AcousticGraphNodes,
  sw: SwitchProfile,
  mods: ModRackState,
  provider?: ProviderSample,
  keyRole: KeyRole = 'alpha',
  cachedSample?: AudioBuffer,
  pitchOffset = 1,
  gainBoost = 1
) {
  const padBus = createPadToneBus(ctx, nodes, mods, gainBoost);
  const rig = getProviderRigBias(provider);
  const rolePitch = keyRole === 'space' ? 0.7 : keyRole === 'modifier' ? 0.88 : 1.0;
  const modPitch = computeSampleModPitch(mods, sw);
  const finalPitch = rig.pitchMult * rolePitch * pitchOffset * modPitch;

  if (cachedSample && cachedSample.duration > 0.01) {
    const src = ctx.createBufferSource();
    src.buffer = cachedSample;
    src.playbackRate.value = Math.max(0.5, Math.min(1.8, rolePitch * pitchOffset * modPitch));
    const g = ctx.createGain();
    g.gain.value = 1.15 * rig.gainMult;
    src.connect(g).connect(padBus);
    src.start(ctx.currentTime);
    src.stop(ctx.currentTime + Math.min(0.45, cachedSample.duration));
    return;
  }

  const now = ctx.currentTime;
  const sig = sw.acousticSignature;
  const activeMods = mods.bypassed ? null : mods;
  const lubeFactor = activeMods ? activeMods.lube205g0 / 100 : 0;
  const peFactor = activeMods ? activeMods.peFoam / 100 : 0;
  const isSilent = sw.type === 'silent';

  if (sw.type === 'clicky' || sw.type === 'tactile') {
    const isClicky = sw.type === 'clicky';
    triggerPitchOsc(
      ctx, padBus, now + 0.008, isClicky ? 0.025 : 0.014, isClicky ? 'triangle' : 'sine',
      sig.clickHz * finalPitch * rig.brightnessOffset, sig.clickHz * 0.45 * finalPitch, isClicky ? 0.62 : 0.25
    );
    if (isClicky) {
      triggerFilteredNoise(ctx, { ...nodes, inputBus: padBus }, now + 0.008, 0.018, 'highpass', 3000 * rig.brightnessOffset, 1.1, 0.54);
    }
  }

  const botTime = now + 0.026;
  const startFreq = sig.fundamentalHz * finalPitch * (1 + peFactor * 0.06);
  const decaySec = Math.max(0.022, sig.decayMs / 1000);
  triggerPitchOsc(
    ctx, padBus, botTime, decaySec + 0.018, 'triangle', startFreq * 1.48,
    Math.max(48, startFreq * 0.5), (isSilent ? 0.22 : 0.78) * (keyRole === 'space' ? 1.25 : 1)
  );
  triggerFilteredNoise(
    ctx, { ...nodes, inputBus: padBus }, botTime, isSilent ? 0.012 : 0.032, 'bandpass',
    sig.bottomOutHz * finalPitch * rig.brightnessOffset,
    activeMods?.switchFilm ? 2.1 : 1.4, (isSilent ? 0.09 : 0.62) * Math.max(0.55, 1 - lubeFactor * 0.2)
  );

  if (activeMods?.stabTuning === 'rattle' || keyRole === 'space') {
    const stabGain = activeMods?.stabTuning === 'rattle' ? 0.36 : 0.14;
    const stabFreq = activeMods?.stabTuning === 'rattle' ? 3900 : 140;
    triggerPitchOsc(ctx, padBus, botTime + 0.004, 0.024, 'triangle', stabFreq, stabFreq * 0.65, stabGain);
  }
}
