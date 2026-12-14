import type { AcousticTelemetry } from '../types/switch';

export const FFT_32_BAND_HZ = Array.from({ length: 32 }, (_, i) =>
  Math.round(60 * Math.pow(12000 / 60, i / 31))
);

export function buildAcousticTelemetryFromPcm(
  samples: Float32Array,
  sampleRate: number,
  mags: Float32Array,
  peakIdx: number,
  peakAmp: number,
  decayMs: number,
  sourceKind: 'measured-wav' | 'measured-browser'
): AcousticTelemetry {
  const binHz = sampleRate / (mags.length * 2);
  let totalEnergy = 1e-12;
  let weightedHz = 0;
  let logGeoSum = 0;
  let arithSum = 0;
  let validBins = 0;

  let subE = 0;
  let bodyE = 0;
  let presE = 0;
  let airE = 0;

  for (let b = 1; b < mags.length; b++) {
    const hz = b * binHz;
    if (hz < 40 || hz > 14000) continue;
    const m = Math.max(1e-7, mags[b]);
    const e = m * m;
    totalEnergy += e;
    weightedHz += e * hz;
    logGeoSum += Math.log(m);
    arithSum += m;
    validBins++;
    if (hz < 250) subE += e;
    else if (hz < 1200) bodyE += e;
    else if (hz < 4000) presE += e;
    else airE += e;
  }

  const spectralCentroidHz = Math.round(weightedHz / totalEnergy);
  const spectralFlatness = validBins > 0
    ? Number(Math.min(1, Math.exp(logGeoSum / validBins) / (arithSum / validBins + 1e-9)).toFixed(3))
    : 0.25;

  let rolloffAccum = 0;
  let spectralRolloffHz = spectralCentroidHz;
  for (let b = 1; b < mags.length; b++) {
    const hz = b * binHz;
    if (hz < 40 || hz > 14000) continue;
    rolloffAccum += mags[b] * mags[b];
    if (rolloffAccum >= totalEnergy * 0.85) { spectralRolloffHz = Math.round(hz); break; }
  }

  const sliceEnd = Math.min(samples.length, peakIdx + Math.round(sampleRate * 0.08));
  let zcrCount = 0;
  let sqSum = 0;
  const sliceLen = Math.max(1, sliceEnd - peakIdx);
  for (let i = peakIdx + 1; i < sliceEnd; i++) {
    sqSum += samples[i] * samples[i];
    if ((samples[i] >= 0 && samples[i - 1] < 0) || (samples[i] < 0 && samples[i - 1] >= 0)) zcrCount++;
  }
  const rms = Math.sqrt(sqSum / sliceLen) + 1e-9;
  const crestFactorDb = Number(Math.max(3, Math.min(26, 20 * Math.log10(peakAmp / rms))).toFixed(1));
  const zeroCrossingRateHz = Math.round((zcrCount / (sliceLen / sampleRate)) * 0.5);

  let attackSamples = Math.round(sampleRate * 0.0015);
  for (let i = peakIdx; i >= Math.max(0, peakIdx - Math.round(sampleRate * 0.02)); i--) {
    if (Math.abs(samples[i]) <= peakAmp * 0.1) { attackSamples = Math.max(1, peakIdx - i); break; }
  }
  const attackTimeMs = Number(Math.max(0.2, (attackSamples / sampleRate) * 1000).toFixed(2));

  const peaks: Array<{ hz: number; mag: number }> = [];
  for (let b = 2; b < mags.length - 2; b++) {
    const hz = b * binHz;
    if (hz >= 75 && hz <= 8000 && mags[b] > mags[b - 1] && mags[b] > mags[b + 1]) {
      peaks.push({ hz: Math.round(hz), mag: mags[b] });
    }
  }
  peaks.sort((a, b) => b.mag - a.mag);
  const harmonicPeaksHz: number[] = [];
  for (const p of peaks) {
    if (harmonicPeaksHz.every((existing) => Math.abs(existing - p.hz) > 140)) harmonicPeaksHz.push(p.hz);
    if (harmonicPeaksHz.length >= 3) break;
  }

  const maxMag = peaks[0]?.mag || 1;
  const fftBins32 = FFT_32_BAND_HZ.map((hz) => {
    const lo = Math.max(1, Math.floor((hz * 0.86) / binHz));
    const hi = Math.min(mags.length - 1, Math.ceil((hz * 1.15) / binHz));
    let best = 0;
    for (let b = lo; b <= hi; b++) if (mags[b] > best) best = mags[b];
    const dbNorm = Math.max(0, 1 + Math.log10(Math.max(1e-4, best / maxMag)) / 2.6);
    return Math.max(4, Math.min(100, Math.round(dbNorm * 100)));
  });

  const envSteps = 24;
  const envSpan = Math.min(samples.length - peakIdx, Math.round(sampleRate * 0.09));
  const stepN = Math.max(1, Math.floor(envSpan / envSteps));
  const waveformEnvelope = Array.from({ length: envSteps }, (_, k) => {
    let localPeak = 0;
    for (let j = 0; j < stepN && peakIdx + k * stepN + j < samples.length; j++) {
      localPeak = Math.max(localPeak, Math.abs(samples[peakIdx + k * stepN + j]));
    }
    return Math.max(2, Math.min(100, Math.round((localPeak / peakAmp) * 100)));
  });

  const bandSum = subE + bodyE + presE + airE + 1e-12;
  const subPct = Math.round((subE / bandSum) * 100);
  const bodyPct = Math.round((bodyE / bandSum) * 100);
  const presPct = Math.round((presE / bandSum) * 100);
  const airPct = Math.max(0, 100 - subPct - bodyPct - presPct);

  return {
    sourceKind,
    sampleRateHz: sampleRate,
    spectralCentroidHz,
    spectralRolloffHz,
    spectralFlatness,
    zeroCrossingRateHz,
    crestFactorDb,
    attackTimeMs,
    decay60Ms: Math.round(decayMs * 1.95),
    harmonicToNoiseDb: Number(Math.max(2, Math.min(28, (1 - spectralFlatness) * 24)).toFixed(1)),
    bandEnergyPct: { subBass: subPct, body: bodyPct, presence: presPct, air: airPct },
    harmonicPeaksHz,
    fftBins32,
    waveformEnvelope,
  };
}
