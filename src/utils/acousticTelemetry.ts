import { computeDspFilterTargets } from '../audio/dspCoefficients';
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
  const tape = active ? active.tapeMod : 0;
  const caseFoam = active ? active.caseFoam / 100 : 0.3;

  const baseBins = sw.acousticTelemetry?.fftBins32;
  const fftBins32 = FFT_32_BAND_HZ.map((hz, idx) => {
    let val = baseBins ? baseBins[idx] : 22;
    if (!baseBins) {
      const fDist = Math.abs(Math.log2(hz / sig.fundamentalHz));
      const bDist = Math.abs(Math.log2(hz / sig.bottomOutHz));
      const cDist = Math.abs(Math.log2(hz / sig.clickHz));
      val += Math.max(0, 52 - fDist * 20) * (0.6 + sig.thockBias * 0.45);
      val += Math.max(0, 40 - bDist * 18);
      val += Math.max(0, 44 - cDist * 21) * sig.clickPresence;
      if (hz >= 2800) val += sig.scratchFactor * 18;
    }
    if (ov && hz >= ov.tape.freqHz * 0.65 && hz <= ov.tape.freqHz * 1.6) val += tape * 6.0 * ov.tape.gainMult;
    if (hz >= 4200 && tape > 0) val -= tape * 2.6;
    if (ov && hz >= ov.foam.freqHz * 0.72 && hz <= ov.foam.freqHz * 1.42) val += pe * 17.5 * ov.foam.gainMult;
    if (hz >= 3200) val -= lube * 17 * (ov ? ov.lube.lpfMult : 1);
    if (active?.plateMaterial === 'brass' && hz >= 2400) val += 10;
    if (active?.plateMaterial === 'carbon-fiber' && hz >= 1900) val += 8.5;
    if ((active?.plateMaterial === 'pom' || active?.plateMaterial === 'pp') && hz <= 420) val += active.plateMaterial === 'pp' ? 11 : 9.5;
    if ((active?.mountStyle === 'gasket' || active?.mountStyle === 'o-ring') && hz <= 360) val += 6;
    if (active?.mountStyle === 'tray' && hz >= 1800) val += 7.5;
    if (ov && active && hz <= 240) val += ov.dampener.subBias * (0.35 + caseFoam * 0.65);
    return Math.max(5, Math.min(100, Math.round(val)));
  });

  let subE = 0, bodyE = 0, presE = 0, airE = 0, weighted = 0, sumW = 0;
  FFT_32_BAND_HZ.forEach((hz, i) => {
    const lin = Math.pow(10, fftBins32[i] / 50);
    weighted += lin * hz;
    sumW += lin;
    if (hz < 250) subE += lin;
    else if (hz < 1200) bodyE += lin;
    else if (hz < 4000) presE += lin;
    else airE += lin;
  });

  const tot = subE + bodyE + presE + airE + 1e-9;
  const subBass = Math.round((subE / tot) * 100);
  const body = Math.round((bodyE / tot) * 100);
  const presence = Math.round((presE / tot) * 100);
  const air = Math.max(0, 100 - subBass - body - presence);

  const wetBias = ov ? ov.dampener.wetMult : 1;
  const decayMs = Math.max(14, Math.round(sig.decayMs * (1 - caseFoam * 0.22 + (active?.mountStyle === 'tray' ? 0.14 : 0)) * (0.7 + wetBias * 0.3)));
  const waveformEnvelope = sw.acousticTelemetry?.waveformEnvelope && !active
    ? sw.acousticTelemetry.waveformEnvelope
    : Array.from({ length: 24 }, (_, k) => Math.max(3, Math.round(100 * Math.exp((-k * 3.4) / Math.max(12, decayMs * 0.45)))));

  return {
    sourceKind: sw.acousticTelemetry?.sourceKind && !active ? sw.acousticTelemetry.sourceKind : 'dsp-modeled',
    sampleRateHz: sw.acousticTelemetry?.sampleRateHz ?? 48000,
    spectralCentroidHz: sw.acousticTelemetry && !active ? sw.acousticTelemetry.spectralCentroidHz : Math.round(weighted / Math.max(1e-6, sumW)),
    spectralRolloffHz: sw.acousticTelemetry && !active ? sw.acousticTelemetry.spectralRolloffHz : Math.round((sig.topOutHz + sig.clickHz * sig.clickPresence) * (1 - lube * 0.28)),
    spectralFlatness: sw.acousticTelemetry && !active ? sw.acousticTelemetry.spectralFlatness : Number((0.14 + sig.scratchFactor * 0.55 * (1 - lube * 0.7)).toFixed(3)),
    zeroCrossingRateHz: sw.acousticTelemetry && !active ? sw.acousticTelemetry.zeroCrossingRateHz : Math.round(sig.bottomOutHz * 1.15 + sig.clickHz * sig.clickPresence * 0.45),
    crestFactorDb: sw.acousticTelemetry && !active ? sw.acousticTelemetry.crestFactorDb : Number((11.5 + sig.clickPresence * 5.5 + pe * 2.2 - lube * 1.5).toFixed(1)),
    attackTimeMs: sw.acousticTelemetry && !active ? sw.acousticTelemetry.attackTimeMs : Number((sw.type === 'silent' ? 2.4 : sw.type === 'clicky' ? 0.65 : 1.15).toFixed(2)),
    decay60Ms: Math.round(decayMs * 1.95),
    harmonicToNoiseDb: sw.acousticTelemetry && !active ? sw.acousticTelemetry.harmonicToNoiseDb : Number((16 - sig.scratchFactor * 14 + lube * 4.5).toFixed(1)),
    bandEnergyPct: { subBass, body, presence, air },
    harmonicPeaksHz: sw.acousticTelemetry?.harmonicPeaksHz?.length ? sw.acousticTelemetry.harmonicPeaksHz : [sig.fundamentalHz, sig.bottomOutHz, sig.clickHz],
    fftBins32,
    waveformEnvelope,
  };
}

export function getActiveDspChainReadout(mods: ModRackState) {
  const t = computeDspFilterTargets(mods);
  return {
    lubeLpfHz: t.lubeLpfHz,
    tapePeakDb: t.tapePeakDb,
    peFoamPeakDb: t.peFoamPeakDb,
    plateHz: t.plateHz, plateQ: t.plateQ, plateDb: t.plateDb,
    keycapHz: t.keycapHz, keycapQ: t.keycapQ, keycapDb: t.keycapDb,
    mountHz: t.mountHz, mountQ: t.mountQ, mountDb: t.mountDb,
    wetMixPct: Math.round(t.wetGain * 100),
    dryGainPct: Math.round(t.dryGain * 100),
  };
}
