import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { SwitchProfile } from '../types/switch';
import { deriveEffectiveTelemetry, hzToMusicalNote } from './acousticTelemetry';
import { computeMechanicalCalculus } from './mechanicalMath';

export interface NerdCompareSubject {
  slotLabel: string;
  sw: SwitchProfile;
  color: string;
  metrics: Array<{ label: string; value: string }>;
}

export function pickNerdPool(switches: SwitchProfile[]): SwitchProfile[] {
  const curated = switches.filter((s) => s.sourceOrigin === 'curated');
  return curated.length >= 16 ? curated : switches.slice(0, Math.min(80, switches.length));
}

export function buildNerdMetricSummary(
  sw: SwitchProfile,
  includeAdvancedCalc: boolean,
  omitMusicalNote = false
): Array<{ label: string; value: string }> {
  const calc = computeMechanicalCalculus(sw);
  const tel = deriveEffectiveTelemetry(sw, DEFAULT_MOD_RACK);
  const fundNote = omitMusicalNote ? '' : ` (${hzToMusicalNote(sw.acousticSignature.fundamentalHz)})`;
  const base = [
    { label: 'Type / Sound', value: `${sw.type} · ${sw.soundProfile}` },
    { label: 'Force', value: `${calc.preloadGf}g pre → ${sw.actuationForce}g → ${sw.bottomOutForce}g` },
    { label: 'Travel', value: `${sw.preTravel}mm / ${sw.totalTravel}mm` },
    { label: 'f₀ Fundamental', value: `${sw.acousticSignature.fundamentalHz} Hz${fundNote}` },
    { label: 'Spectral Centroid', value: `${tel.spectralCentroidHz} Hz` },
    { label: 'Bands (Sub/Body/Pres/Air)', value: `${tel.bandEnergyPct.subBass}% / ${tel.bandEnergyPct.body}% / ${tel.bandEnergyPct.presence}% / ${tel.bandEnergyPct.air}%` },
    { label: 'Decay60 / HNR', value: `${tel.decay60Ms} ms · ${tel.harmonicToNoiseDb} dB` },
  ];
  if (!includeAdvancedCalc) return base;
  return [
    ...base,
    { label: 'Spring Rate / Tactile Drop', value: `${calc.springRateGfPerMm} gf/mm · ${calc.tactileDropGf} gf (${calc.tactileDropPct}%)` },
    { label: 'Work (Act / Total)', value: `${calc.actuationWorkMj} mJ / ${calc.totalWorkMj} mJ` },
    { label: 'Bottom Peak / Crest', value: `${sw.acousticSignature.bottomOutHz} Hz · ${tel.crestFactorDb} dB` },
  ];
}
