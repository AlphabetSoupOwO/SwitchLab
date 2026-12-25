import type { QuarantineReason, SwitchProfile } from '../types/switch';

export const QUARANTINE_REASON_LABELS: Record<QuarantineReason, string> = {
  'source-quarantine': 'Explicit sourceQuarantine entry',
  'corrupt-audio': 'Corrupt audio / invalid signal data',
  'unplayable-audio': 'Unplayable or malformed audio URL',
  'dead-audio': 'Dead / silent audio signal',
  'severe-clipping': 'Severe audio clipping',
  'severe-hiss': 'Severe hiss / noise floor failure',
  'signal-failure': 'Signal analysis failure',
  'inverted-force-travel': 'Inverted or invalid force/travel specs',
  'extreme-force-ratio': 'Abnormal force-curve spike',
  'multi-signal-anomaly': 'Multi-signal outlier anomaly',
};

export const QUARANTINE_REASON_ORDER: QuarantineReason[] = [
  'source-quarantine',
  'corrupt-audio',
  'unplayable-audio',
  'dead-audio',
  'severe-clipping',
  'severe-hiss',
  'signal-failure',
  'inverted-force-travel',
  'extreme-force-ratio',
  'multi-signal-anomaly',
];

/** Dealbreaker-only explicit quarantine registry keyed by switch id. */
export const EXPLICIT_SOURCE_QUARANTINE: Record<string, string> = {};

/** Signal dealbreaker cutoffs (calibrated far beyond normal bright/clicky switch recordings). */
export const DEALBREAKER_THRESHOLDS = {
  minPeakAmp: 0.004,
  minSampleRateHz: 8000,
  maxSampleRateHz: 192000,
  maxClipRatio: 0.05,
  minMeasuredCrestDb: 3.5,
  minSnrDb: 6,
  maxNoiseFloorDb: -18,
  minMeasuredHissFlatness: 0.88,
  maxMeasuredHissHnrDb: 3.0,
} as const;

export interface QuarantineInfo {
  reason: QuarantineReason;
  detail: string;
}

function isPlayableAudioUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /[\s\u0000-\u001f]/.test(trimmed)) return false;
  if (/^data:audio\//i.test(trimmed)) return true;
  if (/^blob:/i.test(trimmed)) return true;
  if (/^\/(?!\/)/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function hasCorruptTelemetry(sw: SwitchProfile): string | null {
  const t = sw.acousticTelemetry;
  if (!t) return null;
  const nums = [t.sampleRateHz, t.spectralCentroidHz, t.spectralFlatness, t.crestFactorDb, t.harmonicToNoiseDb, t.decay60Ms];
  if (nums.some((n) => typeof n !== 'number' || !Number.isFinite(n))) {
    return 'Non-finite or NaN acoustic telemetry detected.';
  }
  if (t.sampleRateHz < DEALBREAKER_THRESHOLDS.minSampleRateHz || t.sampleRateHz > DEALBREAKER_THRESHOLDS.maxSampleRateHz) {
    return `Invalid audio sample rate (${t.sampleRateHz} Hz).`;
  }
  if (
    (t.fftBins32.length > 0 && t.fftBins32.some((v) => !Number.isFinite(v))) ||
    (t.waveformEnvelope.length > 0 && t.waveformEnvelope.some((v) => !Number.isFinite(v)))
  ) {
    return 'Corrupt FFT or waveform envelope samples detected.';
  }
  return null;
}

function hasUnplayableProviderAudio(sw: SwitchProfile): string | null {
  for (const p of sw.providers) {
    if (p.providerId === 'switchlab-dsp') continue;
    for (const url of [p.audioUrl, p.upAudioUrl]) {
      if (url !== undefined && url.length > 0 && !isPlayableAudioUrl(url)) {
        return `Unplayable audio URL on ${p.providerName}.`;
      }
    }
  }
  return null;
}

/**
 * Evaluates strictly dealbreaker quarantine triggers.
 * Never quarantines for missing WAV/CSV/spec evidence, unverified tags, or normal DSP drift.
 */
export function evaluateQuarantineDealbreaker(sw: SwitchProfile): QuarantineInfo | null {
  if (sw.sourceQuarantine) {
    return {
      reason: 'source-quarantine',
      detail: typeof sw.sourceQuarantine === 'string' && sw.sourceQuarantine.trim()
        ? sw.sourceQuarantine.trim()
        : QUARANTINE_REASON_LABELS['source-quarantine'],
    };
  }
  const explicitNote = EXPLICIT_SOURCE_QUARANTINE[sw.id];
  if (explicitNote) return { reason: 'source-quarantine', detail: explicitNote };

  const h = sw.audioHealth;
  if (h?.status === 'corrupt') return { reason: 'corrupt-audio', detail: h.error || QUARANTINE_REASON_LABELS['corrupt-audio'] };
  const corruptTelemetry = hasCorruptTelemetry(sw);
  if (corruptTelemetry) return { reason: 'corrupt-audio', detail: corruptTelemetry };

  if (h?.status === 'unplayable') return { reason: 'unplayable-audio', detail: h.error || QUARANTINE_REASON_LABELS['unplayable-audio'] };
  const badUrl = hasUnplayableProviderAudio(sw);
  if (badUrl) return { reason: 'unplayable-audio', detail: badUrl };

  const t = sw.acousticTelemetry;
  if (
    h?.status === 'dead' ||
    (typeof h?.peakAmp === 'number' && Number.isFinite(h.peakAmp) && h.peakAmp < DEALBREAKER_THRESHOLDS.minPeakAmp) ||
    (t && (t.decay60Ms <= 0 || (t.waveformEnvelope.length > 0 && t.waveformEnvelope.every((v) => v <= 0)) || (t.fftBins32.length > 0 && t.fftBins32.every((v) => v <= 0))))
  ) {
    return { reason: 'dead-audio', detail: h?.error || 'Audio signal is silent, empty, or below dead-signal threshold.' };
  }

  const isMeasured = t?.sourceKind === 'measured-wav' || t?.sourceKind === 'measured-browser';
  if (
    (typeof h?.clipRatio === 'number' && Number.isFinite(h.clipRatio) && h.clipRatio >= DEALBREAKER_THRESHOLDS.maxClipRatio) ||
    (isMeasured && t && t.crestFactorDb <= DEALBREAKER_THRESHOLDS.minMeasuredCrestDb)
  ) {
    return { reason: 'severe-clipping', detail: h?.error || 'Recording shows severe brickwall clipping.' };
  }

  if (
    (typeof h?.snrDb === 'number' && Number.isFinite(h.snrDb) && h.snrDb < DEALBREAKER_THRESHOLDS.minSnrDb) ||
    (typeof h?.noiseFloorDb === 'number' && Number.isFinite(h.noiseFloorDb) && h.noiseFloorDb > DEALBREAKER_THRESHOLDS.maxNoiseFloorDb) ||
    (isMeasured && t && t.spectralFlatness >= DEALBREAKER_THRESHOLDS.minMeasuredHissFlatness && t.harmonicToNoiseDb <= DEALBREAKER_THRESHOLDS.maxMeasuredHissHnrDb)
  ) {
    return { reason: 'severe-hiss', detail: h?.error || 'Recording shows severe broadband hiss or noise floor failure.' };
  }

  if (h?.error?.trim()) return { reason: 'signal-failure', detail: h.error.trim() };
  if (sw.quarantineReason) return { reason: sw.quarantineReason, detail: QUARANTINE_REASON_LABELS[sw.quarantineReason] };

  return null;
}
