import type { SwitchDerivedRatings, SwitchProfile } from '../types/switch';
export { buildAutonomousDescription, estimateSwitchDba, inferSoundFromMetrics } from './switchDescription.ts';

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)));

export function scoreToTierGrade(score: number): NonNullable<SwitchDerivedRatings['tierGrade']> {
  if (score >= 90) return 'S';
  if (score >= 84) return 'A+';
  if (score >= 78) return 'A';
  if (score >= 72) return 'B+';
  if (score >= 65) return 'B';
  return 'C';
}

export function computeDerivedRatings(
  sw: Pick<
    SwitchProfile,
    | 'name' | 'type' | 'actuationForce' | 'bottomOutForce' | 'preTravel' | 'totalTravel'
    | 'factoryLubed' | 'acousticSignature' | 'communityScore' | 'soundProfile'
    | 'audioAnalyzed' | 'forceCurve' | 'stemMaterial' | 'bottomHousing'
    | 'scrapedMetadata' | 'acousticTelemetry'
  >,
  sourceOverride?: SwitchDerivedRatings['source'],
  basisOverride?: string
): SwitchDerivedRatings {
  const sig = sw.acousticSignature;
  const stemLow = (sw.stemMaterial || '').toLowerCase();
  const botLow = (sw.bottomHousing || '').toLowerCase();
  const nameLow = (sw.name || '').toLowerCase();
  const isHe = /\bhe\b|magnetic|hall[- ]?effect|lekker/.test(nameLow);
  const scorecard = sw.scrapedMetadata?.scorecardBreakdown || [];
  const pushEntry = scorecard.find((s) => /push\s*feel/i.test(s.metric));
  const wobbleEntry = scorecard.find((s) => /wobble/i.test(s.metric));
  const soundEntry = scorecard.find((s) => /^sound$/i.test(s.metric));
  const rawHyst = sw.scrapedMetadata?.rawSpecFields?.['curve.hysteresisGf'];
  const hystAdj = typeof rawHyst === 'number' ? (rawHyst <= 5 ? 3 : rawHyst >= 12 ? -3 : 0) : 0;
  const polyFrictionBonus = (/ly|uhmwpe|upe|pok/.test(stemLow) ? 5 : /pom/.test(stemLow) ? 2 : 0) + (/pa12|ink|upe/.test(botLow) ? 2 : 0);

  const baseSmooth = 85 - sig.scratchFactor * 52 - sig.pingFactor * 30 + (sw.factoryLubed ? 7 : 0) + polyFrictionBonus + hystAdj + (isHe ? 4 : 0);
  const smoothness = clamp(pushEntry ? baseSmooth * 0.55 + (pushEntry.value / (pushEntry.max || 35)) * 100 * 0.45 : baseSmooth, 38, 98);

  const subBodyRatio = sw.acousticTelemetry
    ? (sw.acousticTelemetry.bandEnergyPct.subBass + sw.acousticTelemetry.bandEnergyPct.body) / 100
    : 0.40 + sig.thockBias * 0.36;
  const nylonWarmth = /nylon|ink|pa66|boba/.test(botLow) ? 7 : 0;
  const warmth = clamp(
    sig.thockBias * 64 + (1 - Math.min(1, Math.max(0, (sig.fundamentalHz - 130) / 230))) * 22 + subBodyRatio * 10 + nylonWarmth,
    20,
    98
  );

  const crispness = clamp(
    sig.clickPresence * 52 + Math.min(1, sig.topOutHz / 2600) * 24 + (sw.type === 'clicky' ? 14 : sw.type === 'tactile' ? 8 : sw.totalTravel <= 3.65 ? 7 : 0) + (soundEntry ? (soundEntry.value / (soundEntry.max || 10)) * 8 : 4),
    18,
    98
  );

  const weightBalance = 1 - Math.min(1, Math.abs(sw.bottomOutForce - 60) / 38);
  const travelWindow = sw.totalTravel >= 3.2 && sw.totalTravel <= 4.1 ? 11 : 6;
  const baseControl = 62 + weightBalance * 24 + travelWindow - sig.pingFactor * 16;
  const control = clamp(wobbleEntry ? baseControl * 0.5 + (wobbleEntry.value / (wobbleEntry.max || 25)) * 100 * 0.5 : baseControl, 40, 97);

  const quietness = clamp(
    (sw.type === 'silent' ? 94 : sw.type === 'clicky' ? 28 : 66) - sig.clickPresence * 26 - Math.max(0, (sig.decayMs - 34) * 0.45) + (sw.type !== 'clicky' ? sig.thockBias * 14 : 0),
    16,
    98
  );

  const speed = clamp(
    92 - Math.max(0, (sw.preTravel - 1.1) * 16) - Math.max(0, (sw.totalTravel - 3.3) * 11) - Math.max(0, (sw.actuationForce - 38) * 0.65) + (sw.type === 'linear' ? 6 : 0) + (isHe ? 5 : 0),
    35,
    98
  );

  const forceComfort = 1 - Math.min(1, Math.abs(sw.bottomOutForce - 57) / 34);
  const comfort = clamp(
    54 + forceComfort * 26 + (sw.totalTravel >= 3.5 ? 9 : 4) + (sw.factoryLubed ? 6 : 0) - (sw.type === 'clicky' ? 4 : 0),
    40,
    97
  );

  const stockReadiness = clamp(
    (sw.factoryLubed ? 84 : 62) - sig.scratchFactor * 42 - sig.pingFactor * 36 + (wobbleEntry ? (wobbleEntry.value / (wobbleEntry.max || 25)) * 14 : 6),
    34,
    98
  );

  const acousticComposite = clamp(
    sw.type === 'silent'
      ? smoothness * 0.32 + quietness * 0.34 + control * 0.2 + comfort * 0.14
      : sw.type === 'clicky'
        ? crispness * 0.34 + control * 0.26 + smoothness * 0.22 + stockReadiness * 0.18
        : smoothness * 0.3 + control * 0.24 + Math.max(warmth, crispness) * 0.24 + stockReadiness * 0.22,
    45,
    97
  );
  // Normalize ThereminGoat scorecard (typically 38-87) fairly onto the studio 100-pt scale
  const calibratedScore = sw.communityScore ? clamp(36 + (sw.communityScore - 35) * 1.12, 42, 98) : null;
  const overall = calibratedScore ? clamp(calibratedScore * 0.58 + acousticComposite * 0.42, 42, 98) : acousticComposite;
  const tierGrade = scoreToTierGrade(overall);

  const curve = Array.isArray(sw.forceCurve) ? sw.forceCurve : [];
  const hasMeasuredCurve = curve.length >= 10 && curve.some((p) => p.mm !== 2.0 && p.mm !== 4.0);
  const source: SwitchDerivedRatings['source'] =
    sourceOverride ??
    (sw.audioAnalyzed ? 'audio-waveform' : sw.communityScore ? 'scorecard' : hasMeasuredCurve ? 'force-curve' : 'spec-model');

  const basisNote =
    basisOverride ??
    (source === 'audio-waveform'
      ? `Modeled estimate informed by analyzed WAV (${sig.fundamentalHz} Hz peak, ${sig.decayMs} ms decay)`
      : source === 'scorecard'
        ? `Modeled estimate from community scorecard (${scorecard.length} metrics) + acoustic model`
        : source === 'force-curve'
          ? 'Modeled estimate from force-displacement curve + polymer acoustics'
          : 'Modeled estimate from force specs, travel & housing polymer model');

  return { overall, smoothness, warmth, crispness, control, quietness, speed, comfort, stockReadiness, tierGrade, source, basisNote };
}
