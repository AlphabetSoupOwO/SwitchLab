import type { AcousticSignature, AcousticTelemetry, SwitchType } from '../types/switch';
import { buildAcousticTelemetryFromPcm } from './telemetryMath';

function fftMagnitudes(frame: Float32Array): Float32Array {
  const n = frame.length;
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const hann = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
    re[i] = frame[i] * hann;
  }
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang);
    const wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let curRe = 1;
      let curIm = 0;
      for (let j = 0; j < len / 2; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + len / 2] * curRe - im[i + j + len / 2] * curIm;
        const vIm = re[i + j + len / 2] * curIm + im[i + j + len / 2] * curRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + len / 2] = uRe - vRe;
        im[i + j + len / 2] = uIm - vIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }
  const mags = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) mags[i] = Math.hypot(re[i], im[i]);
  return mags;
}

function bandPeakAndEnergy(mags: Float32Array, binHz: number, minHz: number, maxHz: number) {
  const start = Math.max(1, Math.floor(minHz / binHz));
  const end = Math.min(mags.length - 1, Math.ceil(maxHz / binHz));
  let peakBin = start;
  let peakVal = -1;
  let energy = 0;
  let weightedHz = 0;
  for (let b = start; b <= end; b++) {
    const val = mags[b];
    energy += val * val;
    weightedHz += val * val * b * binHz;
    if (val > peakVal) { peakVal = val; peakBin = b; }
  }
  return { peakHz: Math.round(peakBin * binHz), energy, centroidHz: energy > 0 ? Math.round(weightedHz / energy) : Math.round((minHz + maxHz) / 2) };
}

export function analyzePcmDetailed(
  samples: Float32Array,
  sampleRate: number,
  type: SwitchType,
  sourceKind: 'measured-wav' | 'measured-browser' = 'measured-wav'
): { signature: AcousticSignature; telemetry: AcousticTelemetry } | null {
  if (samples.length < 256 || sampleRate < 8000) return null;
  let peakIdx = 0;
  let peakAmp = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peakAmp) { peakAmp = a; peakIdx = i; }
  }
  if (peakAmp < 0.004) return null;

  const fftSize = 2048;
  const startIdx = Math.max(0, peakIdx - Math.round(sampleRate * 0.004));
  const frame = new Float32Array(fftSize);
  for (let i = 0; i < fftSize && startIdx + i < samples.length; i++) frame[i] = samples[startIdx + i] / peakAmp;

  const mags = fftMagnitudes(frame);
  const binHz = sampleRate / fftSize;
  const low = bandPeakAndEnergy(mags, binHz, 75, 420);
  const mid = bandPeakAndEnergy(mags, binHz, 380, 1650);
  const high = bandPeakAndEnergy(mags, binHz, 1800, 6800);
  const upper = bandPeakAndEnergy(mags, binHz, 800, 4800);
  const totalE = low.energy + mid.energy + high.energy + 1e-9;

  const winSamples = Math.max(32, Math.round(sampleRate * 0.004));
  let decaySamples = Math.round(sampleRate * 0.042);
  const maxSearch = Math.min(samples.length - winSamples, peakIdx + Math.round(sampleRate * 0.14));
  for (let i = peakIdx + winSamples; i < maxSearch; i += winSamples) {
    let sumSq = 0;
    for (let j = 0; j < winSamples; j++) sumSq += samples[i + j] * samples[i + j];
    const rms = Math.sqrt(sumSq / winSamples);
    if (rms < peakAmp * 0.09) { decaySamples = i - peakIdx; break; }
  }
  const decayMs = Math.max(18, Math.min(92, Math.round((decaySamples / sampleRate) * 1000)));

  const upperFriction = bandPeakAndEnergy(mags, binHz, 2400, 8200);
  let logSum = 0, arithSum = 0, fricBins = 0;
  const fLo = Math.max(1, Math.floor(2400 / binHz));
  const fHi = Math.min(mags.length - 1, Math.ceil(8200 / binHz));
  for (let b = fLo; b <= fHi; b++) {
    const m = Math.max(1e-6, mags[b]);
    logSum += Math.log(m);
    arithSum += m;
    fricBins++;
  }
  const upperFlatness = fricBins > 0 ? Math.min(1, Math.exp(logSum / fricBins) / (arithSum / fricBins + 1e-9)) : 0.2;
  const frictionRatio = upperFriction.energy / totalE;
  const scratchFactor = Number(
    Math.max(0.05, Math.min(0.45, type === 'silent' ? 0.07 : upperFlatness * 0.28 + Math.min(0.35, frictionRatio) * 0.24)).toFixed(2)
  );

  // Measure spring ring inside 1500-4500 Hz over a 1024-pt post-impact tail
  // (16-39 ms @ 44.1 kHz / 16-37 ms @ 48 kHz); defaults to 0.08 if <256 tail samples remain, silent override 0.06.
  let pingFactor = 0.08;
  const tailStart = peakIdx + Math.round(sampleRate * 0.016);
  const tailFft = 1024;
  if (tailStart + 256 < samples.length) {
    const tailFrame = new Float32Array(tailFft);
    for (let i = 0; i < tailFft && tailStart + i < samples.length; i++) {
      tailFrame[i] = samples[tailStart + i] / peakAmp;
    }
    const tailMags = fftMagnitudes(tailFrame);
    const tailBinHz = sampleRate / tailFft;
    const pLo = Math.max(1, Math.floor(1500 / tailBinHz));
    const pHi = Math.min(tailMags.length - 1, Math.ceil(4500 / tailBinHz));
    let tailPeak = 0, tailSum = 0, tailBins = 0;
    for (let b = pLo; b <= pHi; b++) {
      tailPeak = Math.max(tailPeak, tailMags[b]);
      tailSum += tailMags[b];
      tailBins++;
    }
    const tailMeanRatio = tailBins > 0 ? tailSum / tailBins : 0;
    const prominence = tailMeanRatio > 1e-5 ? tailPeak / tailMeanRatio : 1;
    const rawPing = Math.max(0, (prominence - 2.1) * 0.055) + Math.min(0.22, tailMeanRatio * 0.28);
    pingFactor = Number(Math.max(0.05, Math.min(0.48, type === 'silent' ? 0.06 : rawPing)).toFixed(2));
  }

  const signature: AcousticSignature = {
    fundamentalHz: Math.max(95, Math.min(410, low.peakHz)),
    clickHz: Math.max(1200, Math.min(6200, high.peakHz)),
    bottomOutHz: Math.max(260, Math.min(1550, mid.peakHz)),
    topOutHz: Math.max(600, Math.min(4400, upper.centroidHz)),
    decayMs,
    scratchFactor,
    pingFactor,
    clickPresence: Number(Math.max(0.06, Math.min(0.95, Math.sqrt(high.energy / totalE) * 1.35)).toFixed(2)),
    thockBias: Number(Math.max(0.18, Math.min(0.95, (low.energy / (low.energy + mid.energy + high.energy * 0.6)) * 1.15)).toFixed(2)),
  };

  const telemetry = buildAcousticTelemetryFromPcm(samples, sampleRate, mags, peakIdx, peakAmp, decayMs, sourceKind);
  return { signature, telemetry };
}

export function analyzePcmSignal(
  samples: Float32Array,
  sampleRate: number,
  type: SwitchType
): AcousticSignature | null {
  return analyzePcmDetailed(samples, sampleRate, type)?.signature ?? null;
}
