import { computeDspFilterTargets, computeSampleModPitch } from './dspCoefficients';
import type { ModRackState, SwitchProfile } from '../types/switch';

type BiquadKind = 'lowpass' | 'peaking' | 'lowshelf';

/** Exact Web Audio / RBJ Audio EQ Cookbook magnitude response in dB at frequency `hz`. */
export function computeBiquadDbAtFreq(
  kind: BiquadKind,
  f0: number,
  q: number,
  gainDb: number,
  hz: number,
  sampleRate = 48000
): number {
  if (kind !== 'lowpass' && Math.abs(gainDb) < 0.02) return 0;
  const clampedF0 = Math.max(20, Math.min(sampleRate * 0.45, f0));
  const w0 = (2 * Math.PI * clampedF0) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = sinW0 / (2 * Math.max(0.2, q));
  const A = Math.pow(10, gainDb / 40);

  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (kind === 'lowpass') {
    b0 = (1 - cosW0) / 2;
    b1 = 1 - cosW0;
    b2 = (1 - cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (kind === 'peaking') {
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else {
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = 2 * A * (A - 1 - (A + 1) * cosW0);
    b2 = A * (A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = -2 * (A - 1 + (A + 1) * cosW0);
    a2 = A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha;
  }

  const w = (2 * Math.PI * hz) / sampleRate;
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cos2W = Math.cos(2 * w);
  const sin2W = Math.sin(2 * w);

  const numRe = b0 + b1 * cosW + b2 * cos2W;
  const numIm = -(b1 * sinW + b2 * sin2W);
  const denRe = a0 + a1 * cosW + a2 * cos2W;
  const denIm = -(a1 * sinW + a2 * sin2W);
  const magSq = (numRe * numRe + numIm * numIm) / Math.max(1e-12, denRe * denRe + denIm * denIm);
  return 10 * Math.log10(Math.max(1e-6, magSq));
}

export function computeDspChainDbAtFreq(mods: ModRackState, hz: number, sampleRate = 48000): number {
  const t = computeDspFilterTargets(mods);
  const lpfQ = mods.bypassed ? 0.5 : 0.65;
  let db = computeBiquadDbAtFreq('lowpass', t.lubeLpfHz, lpfQ, 0, hz, sampleRate);
  if (mods.bypassed) return db;

  db += computeBiquadDbAtFreq('peaking', t.tapeHz, 1.15, t.tapePeakDb, hz, sampleRate);
  db += computeBiquadDbAtFreq('peaking', t.peFoamHz, t.peFoamQ, t.peFoamPeakDb, hz, sampleRate);
  db += computeBiquadDbAtFreq('peaking', t.plateHz, t.plateQ, t.plateDb, hz, sampleRate);
  db += computeBiquadDbAtFreq('peaking', t.keycapHz, t.keycapQ, t.keycapDb, hz, sampleRate);
  db += computeBiquadDbAtFreq('peaking', t.mountHz, t.mountQ, t.mountDb, hz, sampleRate);
  db += computeBiquadDbAtFreq('lowshelf', 185, 0.707, t.caseSubDb, hz, sampleRate);

  if (mods.switchFilm && hz <= 300) db += t.ov.film.qBoost * 0.9;
  const roomBumpDist = Math.abs(Math.log2(Math.max(120, hz) / 1150));
  db += Math.max(0, 1 - roomBumpDist * 0.85) * Math.max(0, t.wetGain - 0.04) * 14;
  return db;
}

export function computeAcousticSourceAtFreq(
  sw: Pick<SwitchProfile, 'acousticSignature' | 'bottomOutForce'>,
  mods: ModRackState,
  hz: number
): number {
  const sig = sw.acousticSignature;
  const pitchMult = computeSampleModPitch(mods, sw);
  const shiftedHz = hz / pitchMult;
  const active = mods.bypassed ? null : mods;
  const lube = active ? active.lube205g0 / 100 : 0;
  const lubeMult = active ? computeDspFilterTargets(mods).ov.lube.scratchMult : 0.85;

  let level = 26;
  const bassDist = Math.abs(Math.log2(shiftedHz / sig.fundamentalHz));
  level += Math.max(0, 42 - bassDist * 18) * (0.6 + sig.thockBias * 0.45);
  const bodyDist = Math.abs(Math.log2(shiftedHz / sig.bottomOutHz));
  level += Math.max(0, 34 - bodyDist * 16);
  const clickDist = Math.abs(Math.log2(shiftedHz / sig.clickHz));
  level += Math.max(0, 38 - clickDist * 19) * sig.clickPresence;
  if (shiftedHz >= 2400) {
    level += sig.scratchFactor * 16 * (1 - lube * lubeMult);
  }
  return level;
}
