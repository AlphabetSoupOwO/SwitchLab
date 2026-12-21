import { computeAcousticSourceAtFreq, computeDspChainDbAtFreq } from '../audio/biquadResponse';
import { computeDspFilterTargets, computeSampleModPitch } from '../audio/dspCoefficients';
import { FFT_32_BAND_HZ } from '../audio/telemetryMath';
import { resolveOverkillMods } from '../data/advancedModCatalog';
import type { AcousticTelemetry, ModRackState, SwitchProfile } from '../types/switch';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function hzToMusicalNote(hz: number): string {
  if (hz <= 20) return '—';
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const oct = Math.floor(midi / 12) - 1;
  return `${name}${oct}`;
}

export function hzToWavelengthMm(hz: number): number {
  return hz > 0 ? Math.round(343000 / hz) : 0;
}

export function deriveEffectiveTelemetry(sw: SwitchProfile, mods: ModRackState): AcousticTelemetry {
  const sig = sw.acousticSignature;
  const active = mods.bypassed ? null : mods;
  const ov = active ? resolveOverkillMods(active) : null;
  const pe = active ? active.peFoam / 100 : 0;
  const lube = active ? active.lube205g0 / 100 : 0;
  const caseFoam = active ? active.caseFoam / 100 : 0.3;
  const pitchMult = computeSampleModPitch(mods, sw);

  const baseBins = sw.acousticTelemetry?.fftBins32;
  const bypassedMods: ModRackState = { ...mods, bypassed: true };
  const fftBins32 = FFT_32_BAND_HZ.map((hz, idx) => {
    const eqDb = computeDspChainDbAtFreq(mods, hz);
    if (baseBins) {
      if (!active) return baseBins[idx];
      const baseEqDb = computeDspChainDbAtFreq(bypassedMods, hz);
      const pitchShiftOffset = (pitchMult - 1) * (hz > 1200 ? 18 : -12);
      return Math.max(4, Math.min(100, Math.round(baseBins[idx] + (eqDb - baseEqDb) * 1.65 + pitchShiftOffset)));
    }
    const src = computeAcousticSourceAtFreq(sw, mods, hz);
    return Math.max(5, Math.min(100, Math.round(src + eqDb * 1.65)));
  });

  let subE = 0, bodyE = 0, presE = 0, airE = 0, weighted = 0, sumW = 0;
  FFT_32_BAND_HZ.forEach((hz, i) => {
    // Pseudo-dB linear weighting (10^(bin/50)) converts normalized 0–100 log plot bins into relative energy weights for centroid & band shares.
    const lin = Math.pow(10, fftBins32[i] / 50);
    weighted += lin * hz;
    sumW += lin;
    if (hz < 250) subE += lin;
    else if (hz < 1200) bodyE += lin;
    else if (hz < 4000) presE += lin;
    else airE += lin;
  });

  const tot = subE + bodyE + presE + airE + 1e-9;
  const calcSub = Math.round((subE / tot) * 100);
  const calcBody = Math.round((bodyE / tot) * 100);
  const calcPres = Math.round((presE / tot) * 100);
  const calcAir = Math.max(0, 100 - calcSub - calcBody - calcPres);

  const emp = !active ? sw.acousticTelemetry : undefined;
  const bandEnergyPct = emp?.bandEnergyPct ?? { subBass: calcSub, body: calcBody, presence: calcPres, air: calcAir };

  const wetBias = ov ? ov.dampener.wetMult : 1;
  const filmMult = active?.switchFilm && ov ? ov.film.decayMult : 1;
  const decayMs = Math.max(
    14,
    Math.round(sig.decayMs * (1 - caseFoam * 0.22 + (active?.mountStyle === 'tray' ? 0.14 : 0)) * (0.7 + wetBias * 0.3) * filmMult)
  );
  const waveformEnvelope = emp?.waveformEnvelope
    ?? Array.from({ length: 24 }, (_, k) => Math.max(3, Math.round(100 * Math.exp((-k * 3.4) / Math.max(12, decayMs * 0.45)))));

  const t = computeDspFilterTargets(mods);
  const lpfNorm = Math.min(1, t.lubeLpfHz / 14000);
  const spectralRolloffHz = emp?.spectralRolloffHz
    ?? Math.round((sig.topOutHz + sig.clickHz * sig.clickPresence * 0.55) * pitchMult * (0.55 + lpfNorm * 0.45));

  return {
    sourceKind: emp?.sourceKind ?? 'dsp-modeled',
    sampleRateHz: emp?.sampleRateHz ?? 48000,
    spectralCentroidHz: emp?.spectralCentroidHz ?? Math.round(weighted / Math.max(1e-6, sumW)),
    spectralRolloffHz,
    spectralFlatness: emp?.spectralFlatness ?? Number((0.14 + sig.scratchFactor * 0.55 * (1 - lube * (ov?.lube.scratchMult ?? 0.85) * 0.75)).toFixed(3)),
    zeroCrossingRateHz: emp?.zeroCrossingRateHz ?? Math.round((sig.bottomOutHz * 1.15 + sig.clickHz * sig.clickPresence * 0.45) * pitchMult * (0.7 + lpfNorm * 0.3)),
    crestFactorDb: emp?.crestFactorDb ?? Number((11.5 + sig.clickPresence * 5.5 + pe * 2.2 - lube * 1.4).toFixed(1)),
    attackTimeMs: emp?.attackTimeMs ?? Number((sw.type === 'silent' ? 2.4 : sw.type === 'clicky' ? 0.65 : 1.15).toFixed(2)),
    decay60Ms: emp?.decay60Ms ?? Math.round(decayMs * 1.95),
    harmonicToNoiseDb: emp?.harmonicToNoiseDb ?? Number((16 - sig.scratchFactor * 14 + lube * 4.5 + (active?.switchFilm ? 1.4 : 0)).toFixed(1)),
    bandEnergyPct,
    harmonicPeaksHz: emp?.harmonicPeaksHz?.length
      ? emp.harmonicPeaksHz
      : [Math.round(sig.fundamentalHz * pitchMult), Math.round(sig.bottomOutHz * pitchMult), Math.round(sig.clickHz * pitchMult)],
    fftBins32,
    waveformEnvelope,
  };
}

export function getActiveDspChainReadout(mods: ModRackState) {
  const t = computeDspFilterTargets(mods);
  return {
    lubeLpfHz: t.lubeLpfHz,
    tapeHz: t.tapeHz,
    tapePeakDb: t.tapePeakDb,
    peFoamHz: t.peFoamHz,
    peFoamQ: t.peFoamQ,
    peFoamPeakDb: t.peFoamPeakDb,
    plateHz: t.plateHz, plateQ: t.plateQ, plateDb: t.plateDb,
    keycapHz: t.keycapHz, keycapQ: t.keycapQ, keycapDb: t.keycapDb,
    mountHz: t.mountHz, mountQ: t.mountQ, mountDb: t.mountDb,
    caseSubDb: t.caseSubDb,
    wetMixPct: Math.round(t.wetGain * 100),
    dryGainPct: Math.round(t.dryGain * 100),
  };
}
