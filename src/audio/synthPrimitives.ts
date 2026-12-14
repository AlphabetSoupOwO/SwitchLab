import type { ProviderSample } from '../types/switch';
import type { AcousticGraphNodes } from './dspGraph';

export type KeyRole = 'alpha' | 'space' | 'modifier';

export const TYPING_BURST_PATTERN: Array<{ delay: number; hold: number; role: KeyRole }> = [
  { delay: 0, hold: 62, role: 'alpha' },
  { delay: 98, hold: 58, role: 'alpha' },
  { delay: 190, hold: 64, role: 'alpha' },
  { delay: 295, hold: 74, role: 'space' },
  { delay: 420, hold: 60, role: 'alpha' },
  { delay: 512, hold: 56, role: 'alpha' },
  { delay: 604, hold: 62, role: 'alpha' },
  { delay: 710, hold: 68, role: 'alpha' },
  { delay: 830, hold: 78, role: 'space' },
  { delay: 965, hold: 70, role: 'modifier' },
];

export function getProviderRigBias(provider?: ProviderSample): { pitchMult: number; gainMult: number; brightnessOffset: number } {
  switch (provider?.providerId) {
    case 'keybumps-studio':
      return { pitchMult: 0.94, gainMult: 1.0, brightnessOffset: 0.92 };
    case 'mechvibes-pack':
      return { pitchMult: 1.07, gainMult: 1.05, brightnessOffset: 1.15 };
    case 'theremin-archive':
      return { pitchMult: 1.02, gainMult: 0.9, brightnessOffset: 1.08 };
    default:
      return { pitchMult: 1.0, gainMult: 1.0, brightnessOffset: 1.0 };
  }
}

export function triggerFilteredNoise(
  ctx: AudioContext,
  nodes: AcousticGraphNodes,
  startTime: number,
  duration: number,
  filterType: BiquadFilterType,
  freq: number,
  q: number,
  peakGain: number,
  rampIn = 0
) {
  const maxHz = Math.max(4000, ctx.sampleRate * 0.48);
  const safeFreq = Math.max(30, Math.min(maxHz, Number.isFinite(freq) ? freq : 1200));
  const safeGain = Math.max(0.001, Number.isFinite(peakGain) ? peakGain : 0.01);
  const safeDur = Math.max(0.006, Number.isFinite(duration) ? duration : 0.02);

  const src = ctx.createBufferSource();
  src.buffer = nodes.noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = safeFreq;
  filter.Q.value = Math.max(0.1, Number.isFinite(q) ? q : 1);
  const gain = ctx.createGain();
  if (rampIn > 0 && rampIn < safeDur) {
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(safeGain, startTime + rampIn);
  } else {
    gain.gain.setValueAtTime(safeGain, startTime);
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + safeDur);
  src.connect(filter).connect(gain).connect(nodes.inputBus);
  src.start(startTime);
  src.stop(startTime + safeDur + 0.005);
}

export function triggerPitchOsc(
  ctx: AudioContext,
  inputBus: GainNode,
  startTime: number,
  duration: number,
  type: OscillatorType,
  startHz: number,
  endHz: number,
  peakGain: number
) {
  const maxHz = Math.max(4000, ctx.sampleRate * 0.48);
  const safeStartHz = Math.max(40, Math.min(maxHz, Number.isFinite(startHz) ? startHz : 220));
  const safeEndHz = Math.max(40, Math.min(maxHz, Number.isFinite(endHz) ? endHz : safeStartHz));
  const safeGain = Math.max(0.001, Number.isFinite(peakGain) ? peakGain : 0.01);
  const safeDur = Math.max(0.006, Number.isFinite(duration) ? duration : 0.02);

  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(safeStartHz, startTime);
  if (safeEndHz !== safeStartHz) osc.frequency.exponentialRampToValueAtTime(safeEndHz, startTime + safeDur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(safeGain, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + safeDur + 0.004);
  osc.connect(gain).connect(inputBus);
  osc.start(startTime);
  osc.stop(startTime + safeDur + 0.008);
}
