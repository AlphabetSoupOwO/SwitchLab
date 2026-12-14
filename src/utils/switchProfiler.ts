import type { AcousticSignature, SoundProfile, SwitchDerivedRatings, SwitchProfile } from '../types/switch';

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
    | 'type' | 'actuationForce' | 'bottomOutForce' | 'preTravel' | 'totalTravel'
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
  const scorecard = sw.scrapedMetadata?.scorecardBreakdown || [];
  const pushEntry = scorecard.find((s) => /push\s*feel/i.test(s.metric));
  const wobbleEntry = scorecard.find((s) => /wobble/i.test(s.metric));
  const soundEntry = scorecard.find((s) => /^sound$/i.test(s.metric));
  const polyFrictionBonus = (/ly|uhmwpe|upe|pok/.test(stemLow) ? 5 : /pom/.test(stemLow) ? 2 : 0) + (/pa12|ink|upe/.test(botLow) ? 2 : 0);

  const baseSmooth = 86 - sig.scratchFactor * 52 - sig.pingFactor * 30 + (sw.factoryLubed ? 7 : 0) + polyFrictionBonus;
  const smoothness = clamp(pushEntry ? baseSmooth * 0.55 + (pushEntry.value / (pushEntry.max || 35)) * 100 * 0.45 : baseSmooth, 38, 98);

  const subBodyRatio = sw.acousticTelemetry ? (sw.acousticTelemetry.bandEnergyPct.subBass + sw.acousticTelemetry.bandEnergyPct.body) / 100 : 0.58;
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
    92 - Math.max(0, (sw.preTravel - 1.1) * 16) - Math.max(0, (sw.totalTravel - 3.3) * 11) - Math.max(0, (sw.actuationForce - 38) * 0.65) + (sw.type === 'linear' ? 6 : 0),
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
  const overall = sw.communityScore ? clamp(sw.communityScore * 0.62 + acousticComposite * 0.38, 42, 99) : acousticComposite;
  const tierGrade = scoreToTierGrade(overall);

  const curve = Array.isArray(sw.forceCurve) ? sw.forceCurve : [];
  const hasMeasuredCurve = curve.length >= 10 && curve.some((p) => p.mm !== 2.0 && p.mm !== 4.0);
  const source: SwitchDerivedRatings['source'] =
    sourceOverride ??
    (sw.audioAnalyzed ? 'audio-waveform' : sw.communityScore ? 'scorecard' : hasMeasuredCurve ? 'force-curve' : 'spec-model');

  const basisNote =
    basisOverride ??
    (source === 'audio-waveform'
      ? `Measured from audio waveform (${sig.fundamentalHz} Hz peak, ${sig.decayMs} ms decay)`
      : source === 'scorecard'
        ? `Derived from empirical scorecard (${scorecard.length} metrics) + acoustic model`
        : source === 'force-curve'
          ? 'Derived from force-displacement curve + polymer acoustics'
          : 'Derived from force specs, travel & housing polymer model');

  return { overall, smoothness, warmth, crispness, control, quietness, speed, comfort, stockReadiness, tierGrade, source, basisNote };
}

export function buildAutonomousDescription(
  sw: Pick<
    SwitchProfile,
    'type' | 'soundProfile' | 'actuationForce' | 'bottomOutForce' | 'preTravel' | 'totalTravel' | 'stemMaterial' | 'topHousing' | 'bottomHousing' | 'factoryLubed' | 'acousticSignature' | 'audioAnalyzed' | 'communityScore'
  >,
  extraNote?: string
): string {
  const sig = sw.acousticSignature;
  const weightAdj = sw.bottomOutForce <= 50 ? 'Feather-light' : sw.bottomOutForce <= 58 ? 'Nimble light-weight' : sw.bottomOutForce <= 65 ? 'Balanced mid-weight' : 'Firm, cushioned';
  const typeLabel = sw.type === 'clicky' ? 'clicky' : sw.type === 'tactile' ? 'tactile' : sw.type === 'silent' ? 'dampened silent' : 'linear';
  const tonePhrase =
    sw.soundProfile === 'thock' ? `deep ${sig.fundamentalHz} Hz thocky resonance`
      : sw.soundProfile === 'clack' ? `focused ${sig.fundamentalHz} Hz mid-high clack`
        : sw.soundProfile === 'marbly' ? `poppy ${sig.fundamentalHz} Hz marbly attack`
          : sw.soundProfile === 'crisp' ? `sharp ${sig.clickHz} Hz click-bar snap`
            : sw.soundProfile === 'muted' ? `quiet ${sig.fundamentalHz} Hz muted thud`
              : `rounded ${sig.fundamentalHz} Hz creamy tone`;
  const travelTag = sw.totalTravel <= 3.65 ? `shortened ${sw.totalTravel.toFixed(1)}mm long-pole travel` : `${sw.totalTravel.toFixed(1)}mm full travel`;
  const lubePhrase = sw.factoryLubed ? 'factory-lubed glide' : sig.scratchFactor >= 0.25 ? 'crisp dry stock texture' : 'clean stock glide';
  const signalTag = sw.audioAnalyzed ? ` Measured ${sig.decayMs}ms decay from live audio.` : '';
  const scoreTag = sw.communityScore ? ` Benchmark index ${sw.communityScore}/100.` : '';
  const tail = extraNote ? ` ${extraNote}` : '';
  return `${weightAdj} ${typeLabel} (${sw.actuationForce}g/${sw.bottomOutForce}g) with ${tonePhrase}, ${travelTag}, and ${lubePhrase} in a ${sw.stemMaterial} / ${sw.bottomHousing} build.${signalTag}${scoreTag}${tail}`.trim();
}

export function inferSoundFromMetrics(type: SwitchProfile['type'], sig: AcousticSignature): SoundProfile {
  if (type === 'silent') return 'muted';
  if (type === 'clicky') return 'crisp';
  if (sig.thockBias >= 0.72 || sig.fundamentalHz <= 195) return 'thock';
  if (sig.fundamentalHz >= 275 || sig.bottomOutHz >= 780) return 'clack';
  if (sig.clickPresence >= 0.35) return 'marbly';
  return 'creamy';
}
