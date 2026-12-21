import type { ModRackState, ProviderSample, SwitchDerivedRatings, SwitchProfile } from '../types/switch';

export type ProvenanceKind = 'measured' | 'modeled' | 'curated' | 'mixed';

export interface ProvenanceInfo {
  kind: ProvenanceKind;
  label: string;
  detail: string;
}

export function isModRackActive(mods?: ModRackState | null): boolean {
  return Boolean(mods && !mods.bypassed);
}

export function classifySwitchProvenance(sw: SwitchProfile): ProvenanceInfo {
  if (sw.sourceOrigin === 'curated') {
    return {
      kind: 'curated',
      label: 'Curated Ref',
      detail: 'Hand-tuned SwitchLab baseline reference profile with simulated DSP audio unless a scraped rig is selected.',
    };
  }
  if (sw.sourceOrigin === 'imported') {
    const analyzed = Boolean(sw.audioAnalyzed);
    return analyzed
      ? {
          kind: 'measured',
          label: 'Imported Pack',
          detail: 'User-imported sound pack with FFT-analyzed audio. Reflects a single uploaded recording rig — not a controlled lab measurement.',
        }
      : {
          kind: 'curated',
          label: 'Imported (Unanalyzed)',
          detail: 'User-imported sound pack metadata/stream that has not been FFT-analyzed yet. Telemetry, ratings, and fallback playback remain modeled.',
        };
  }
  const hasMeasuredCsv = sw.scrapedMetadata?.csvSourceFormat === 'csv-measured' && (sw.scrapedMetadata?.csvPointCount || 0) >= 6;
  const hasMeasuredWav = Boolean(sw.audioAnalyzed);
  const hasScorecard = Boolean(sw.scrapedMetadata?.scorecardBreakdown?.length || sw.communityScore);
  const hasScrapedAudio = sw.providers.some((p) => p.providerId !== 'switchlab-dsp' && Boolean(p.audioUrl));

  if (hasMeasuredCsv && hasMeasuredWav) {
    return {
      kind: 'measured',
      label: 'CSV + WAV',
      detail: 'Combines a scraped load-cell CSV and analyzed WAV audio (single-rig, non-lab community data; unit variance applies). Modded playback and ratings remain modeled.',
    };
  }
  if (hasMeasuredCsv) {
    return {
      kind: 'measured',
      label: 'Measured CSV',
      detail: `Scraped force-travel CSV (${sw.scrapedMetadata?.csvPointCount} pts; single-rig, non-lab unit). Playback without recorded WAV uses SwitchLab Physical DSP.`,
    };
  }
  if (hasMeasuredWav) {
    return {
      kind: 'measured',
      label: 'Analyzed WAV',
      detail: 'Telemetry derived from an analyzed scraped WAV recording (single-rig mic/board/desk, non-lab unit variance applies). Force curves and modded outputs are modeled.',
    };
  }
  if (hasScrapedAudio) {
    return {
      kind: 'curated',
      label: 'Scraped Audio (Unanalyzed)',
      detail: 'Includes a linked scraped audio pack that has not been FFT-analyzed yet (single-rig, non-lab source). Acoustic metrics, force curves, and modded outputs are modeled.',
    };
  }
  if (hasScorecard) {
    return {
      kind: 'curated',
      label: 'Scorecard Ref',
      detail: 'Backed by community scorecard review data (single-reviewer, non-lab sheet). Audio playback and force curves are modeled unless measured assets exist.',
    };
  }
  return {
    kind: 'modeled',
    label: 'Modeled Spec',
    detail: 'Synthesized from published switch specs and polymer rules using SwitchLab Physical DSP.',
  };
}

export function classifyProviderProvenance(provider?: ProviderSample | null): ProvenanceInfo {
  if (!provider || provider.providerId === 'switchlab-dsp') {
    return {
      kind: 'modeled',
      label: 'Modeled DSP',
      detail: 'SwitchLab Physical DSP fallback — deterministic synthetic audio generated from switch specs, polymers, and active mods.',
    };
  }
  if (provider.providerId === 'keybumps-studio') {
    return {
      kind: 'curated',
      label: provider.audioUrl ? 'Curated Audio' : 'Curated Ref',
      detail: 'Curated SwitchLab reference profile; playback uses physical DSP shaping on top of baseline acoustics.',
    };
  }
  if (provider.audioUrl) {
    return {
      kind: 'measured',
      label: provider.upAudioUrl ? 'Scraped Dual-WAV' : 'Scraped Audio',
      detail: `Single-rig recording from ${provider.providerName} (${provider.boardContext}) — reflects that mic, desk, case, and unit (not a lab standard). Active mods apply simulated RBJ biquad DSP.`,
    };
  }
  return {
    kind: 'curated',
    label: 'Scraped Specs',
    detail: `Spec/archive entry from ${provider.providerName} without raw audio — playback synthesized by SwitchLab Physical DSP.`,
  };
}

export function classifyForceCurveProvenance(
  sw: SwitchProfile,
  springSwapWeight?: number | null
): ProvenanceInfo {
  const isCsv =
    sw.sourceOrigin !== 'curated' &&
    sw.scrapedMetadata?.csvSourceFormat === 'csv-measured' &&
    (sw.scrapedMetadata?.csvPointCount || 0) >= 6;
  if (isCsv && springSwapWeight) {
    return {
      kind: 'modeled',
      label: 'CSV + Spring Sim',
      detail: `Measured stock CSV rescaled mathematically for a ${springSwapWeight}g swapped spring.`,
    };
  }
  if (isCsv) {
    return {
      kind: 'measured',
      label: 'Measured CSV',
      detail: `Downstroke extracted from scraped load-cell CSV (${sw.scrapedMetadata?.csvPointCount} pts, crush-trimmed). Single-rig, non-lab unit; batch variance applies.`,
    };
  }
  return {
    kind: 'modeled',
    label: springSwapWeight ? 'Modeled + Spring' : 'Modeled Curve',
    detail: springSwapWeight
      ? `Parametric curve modeled from specs and rescaled for a ${springSwapWeight}g swapped spring.`
      : 'Parametric force-travel estimate modeled from published actuation/bottom-out specs — not a lab CSV.',
  };
}

export function classifyRatingsProvenance(
  ratings?: SwitchDerivedRatings,
  sw?: Pick<SwitchProfile, 'sourceOrigin'>
): ProvenanceInfo {
  const src = ratings?.source ?? 'spec-model';
  if (src === 'audio-waveform') {
    return {
      kind: 'modeled',
      label: 'Est. · Audio Input',
      detail: 'Modeled rating estimates informed by analyzed single-rig WAV telemetry. Not a per-unit lab measurement.',
    };
  }
  if (src === 'scorecard') {
    return {
      kind: 'modeled',
      label: 'Est. · Scorecard',
      detail: 'Modeled rating estimates blended with community scorecard data (single-reviewer, non-lab). Not a per-unit lab measurement.',
    };
  }
  if (src === 'force-curve') {
    return {
      kind: 'modeled',
      label: 'Est. · CSV Input',
      detail: 'Modeled rating estimates informed by a single-rig force-displacement CSV. Not a per-unit lab measurement.',
    };
  }
  if (sw?.sourceOrigin === 'curated') {
    return {
      kind: 'modeled',
      label: 'Est. · Curated Ref',
      detail: 'Derived rating estimates built from SwitchLab curated reference specs and polymer acoustics (no raw force CSV attached).',
    };
  }
  return {
    kind: 'modeled',
    label: 'Est. · Spec Model',
    detail: 'Heuristic rating estimates computed from published switch specs and polymer rules.',
  };
}
