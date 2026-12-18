import type { ModRackState } from '../types/switch';
import { computeDspFilterTargets } from './dspCoefficients';

export interface AcousticGraphNodes {
  inputBus: GainNode;
  lubeFilter: BiquadFilterNode;
  tapeFilter: BiquadFilterNode;
  peFoamFilter: BiquadFilterNode;
  plateFilter: BiquadFilterNode;
  keycapFilter: BiquadFilterNode;
  mountFilter: BiquadFilterNode;
  caseSubFilter: BiquadFilterNode;
  dryGain: GainNode;
  wetGain: GainNode;
  convolver: ConvolverNode;
  compressor: DynamicsCompressorNode;
  analyser: AnalyserNode;
  masterGain: GainNode;
  noiseBuffer: AudioBuffer;
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.35);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function createCaseImpulse(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.09);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const t = i / length;
    const metallicMode = Math.sin(i * 0.095) * 0.45 + Math.sin(i * 0.21) * 0.25;
    data[i] = (Math.random() * 0.6 + metallicMode) * Math.pow(1 - t, 3.2);
  }
  return buffer;
}

export function buildAcousticGraph(ctx: AudioContext): AcousticGraphNodes {
  const inputBus = ctx.createGain();
  const lubeFilter = ctx.createBiquadFilter();
  const tapeFilter = ctx.createBiquadFilter();
  const peFoamFilter = ctx.createBiquadFilter();
  const plateFilter = ctx.createBiquadFilter();
  const keycapFilter = ctx.createBiquadFilter();
  const mountFilter = ctx.createBiquadFilter();
  const caseSubFilter = ctx.createBiquadFilter();
  const dryGain = ctx.createGain();
  const wetGain = ctx.createGain();
  const convolver = ctx.createConvolver();
  const compressor = ctx.createDynamicsCompressor();
  const analyser = ctx.createAnalyser();
  const masterGain = ctx.createGain();

  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.62;
  compressor.threshold.value = -9;
  compressor.knee.value = 12;
  compressor.ratio.value = 3.2;
  compressor.attack.value = 0.002;
  compressor.release.value = 0.09;
  masterGain.gain.value = 0.92;

  convolver.buffer = createCaseImpulse(ctx);
  const noiseBuffer = createNoiseBuffer(ctx);

  inputBus
    .connect(lubeFilter)
    .connect(tapeFilter)
    .connect(peFoamFilter)
    .connect(plateFilter)
    .connect(keycapFilter)
    .connect(mountFilter)
    .connect(caseSubFilter);
  caseSubFilter.connect(dryGain);
  caseSubFilter.connect(convolver);
  convolver.connect(wetGain);
  dryGain.connect(compressor);
  wetGain.connect(compressor);
  compressor.connect(analyser).connect(masterGain).connect(ctx.destination);

  return {
    inputBus, lubeFilter, tapeFilter, peFoamFilter, plateFilter, keycapFilter,
    mountFilter, caseSubFilter, dryGain, wetGain, convolver, compressor, analyser, masterGain, noiseBuffer,
  };
}

export function applyModFilterChain(ctx: AudioContext, nodes: AcousticGraphNodes, mods: ModRackState) {
  const now = ctx.currentTime;
  const { lubeFilter, tapeFilter, peFoamFilter, plateFilter, keycapFilter, mountFilter, caseSubFilter, dryGain, wetGain } = nodes;
  const t = computeDspFilterTargets(mods);

  lubeFilter.type = 'lowpass';
  lubeFilter.frequency.setTargetAtTime(t.lubeLpfHz, now, 0.02);
  lubeFilter.Q.setTargetAtTime(mods.bypassed ? 0.5 : 0.65, now, 0.02);

  tapeFilter.type = 'peaking';
  tapeFilter.frequency.setTargetAtTime(t.tapeHz, now, 0.02);
  tapeFilter.Q.setTargetAtTime(1.15, now, 0.02);
  tapeFilter.gain.setTargetAtTime(t.tapePeakDb, now, 0.02);

  peFoamFilter.type = 'peaking';
  peFoamFilter.frequency.setTargetAtTime(t.peFoamHz, now, 0.02);
  peFoamFilter.Q.setTargetAtTime(t.peFoamQ, now, 0.02);
  peFoamFilter.gain.setTargetAtTime(t.peFoamPeakDb, now, 0.02);

  plateFilter.type = 'peaking';
  plateFilter.frequency.setTargetAtTime(t.plateHz, now, 0.02);
  plateFilter.Q.setTargetAtTime(t.plateQ, now, 0.02);
  plateFilter.gain.setTargetAtTime(t.plateDb, now, 0.02);

  keycapFilter.type = 'peaking';
  keycapFilter.frequency.setTargetAtTime(t.keycapHz, now, 0.02);
  keycapFilter.Q.setTargetAtTime(t.keycapQ, now, 0.02);
  keycapFilter.gain.setTargetAtTime(t.keycapDb, now, 0.02);

  mountFilter.type = 'peaking';
  mountFilter.frequency.setTargetAtTime(t.mountHz, now, 0.02);
  mountFilter.Q.setTargetAtTime(t.mountQ, now, 0.02);
  mountFilter.gain.setTargetAtTime(t.mountDb, now, 0.02);

  caseSubFilter.type = 'lowshelf';
  caseSubFilter.frequency.setTargetAtTime(185, now, 0.02);
  caseSubFilter.gain.setTargetAtTime(t.caseSubDb, now, 0.02);

  dryGain.gain.setTargetAtTime(t.dryGain, now, 0.02);
  wetGain.gain.setTargetAtTime(t.wetGain, now, 0.02);
}
