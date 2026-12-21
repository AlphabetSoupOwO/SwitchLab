import type { AcousticSignature, ForceCurvePoint, SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import { findTactileBumpMetrics } from './curveSanitizer.ts';

export function estimateSwitchDba(
  sw: Pick<SwitchProfile, 'type' | 'acousticSignature' | 'totalTravel'>
): number {
  const sig = sw.acousticSignature;
  const raw =
    (sw.type === 'silent' ? 39 : sw.type === 'clicky' ? 63 : 51) +
    sig.clickPresence * 10 +
    (sw.totalTravel <= 3.65 ? 2.5 : 0) -
    sig.thockBias * 3.5;
  return Math.max(38, Math.min(72, Math.round(raw)));
}

function detectTactileProfile(forceCurve?: ForceCurvePoint[]): 'p-bump' | 'd-bump' {
  if (!Array.isArray(forceCurve) || forceCurve.length < 6) return 'd-bump';
  const maxMm = forceCurve[forceCurve.length - 1]?.mm ?? 4;
  const bump = findTactileBumpMetrics(forceCurve, maxMm);
  return bump.dropPct >= 20 ? 'p-bump' : 'd-bump';
}

export function buildAutonomousDescription(
  sw: Pick<
    SwitchProfile,
    | 'name' | 'type' | 'soundProfile' | 'actuationForce' | 'bottomOutForce'
    | 'preTravel' | 'totalTravel' | 'stemMaterial' | 'topHousing' | 'bottomHousing'
    | 'factoryLubed' | 'acousticSignature' | 'audioAnalyzed' | 'communityScore' | 'forceCurve'
  >,
  extraNote?: string
): string {
  const sig = sw.acousticSignature;
  const nameLow = (sw.name || '').toLowerCase();
  const isHe = /\bhe\b|magnetic|hall[- ]?effect|lekker/.test(nameLow);
  const isClickBar = /box|bar|clickiez/.test(nameLow);
  const weightAdj = sw.bottomOutForce <= 50 ? 'Feather-light' : sw.bottomOutForce <= 58 ? 'Nimble light-weight' : sw.bottomOutForce <= 65 ? 'Balanced mid-weight' : 'Firm, cushioned';

  let typeLabel: string;
  if (isHe) {
    typeLabel = 'magnetic Hall-Effect linear';
  } else if (sw.type === 'clicky') {
    typeLabel = isClickBar ? 'click-bar clicky' : 'click-jacket clicky';
  } else if (sw.type === 'tactile') {
    typeLabel = detectTactileProfile(sw.forceCurve) === 'p-bump' ? 'sharp P-bump tactile' : 'rounded D-bump tactile';
  } else if (sw.type === 'silent') {
    typeLabel = 'dampened silent';
  } else {
    typeLabel = 'linear';
  }

  let tonePhrase: string;
  if (sw.soundProfile === 'thock') tonePhrase = `deep ${sig.fundamentalHz} Hz thocky resonance`;
  else if (sw.soundProfile === 'clack') tonePhrase = `focused ${sig.fundamentalHz} Hz mid-high clack`;
  else if (sw.soundProfile === 'marbly') tonePhrase = `poppy ${sig.fundamentalHz} Hz marbly attack`;
  else if (sw.soundProfile === 'crisp') {
    tonePhrase = sw.type === 'clicky'
      ? `sharp ${sig.clickHz} Hz ${isClickBar ? 'click-bar' : 'click-jacket'} snap`
      : `bright ${sig.clickHz} Hz upper snap`;
  } else if (sw.soundProfile === 'muted') tonePhrase = `quiet ${sig.fundamentalHz} Hz muted thud`;
  else tonePhrase = `rounded ${sig.fundamentalHz} Hz creamy tone`;

  const travelTag = sw.totalTravel <= 3.65 ? `shortened ${sw.totalTravel.toFixed(1)}mm long-pole travel` : `${sw.totalTravel.toFixed(1)}mm full travel`;
  const lubePhrase = isHe
    ? 'contactless contactless-stem glide'
    : sw.factoryLubed
      ? 'factory-lubed glide'
      : sig.scratchFactor >= 0.25
        ? 'crisp dry stock texture'
        : 'clean stock glide';
  const cleanLubePhrase = lubePhrase.replace('contactless contactless-stem', 'contactless stem');
  const housingSummary = sw.topHousing.toLowerCase() === sw.bottomHousing.toLowerCase()
    ? `${sw.stemMaterial} / All-${sw.bottomHousing}`
    : `${sw.stemMaterial} / ${sw.topHousing} + ${sw.bottomHousing}`;
  const signalTag = sw.audioAnalyzed ? ` Analyzed ${sig.decayMs}ms decay from scraped single-rig WAV.` : '';
  const scoreTag = sw.communityScore ? ` Raw community score ${sw.communityScore}/100 (uncalibrated).` : '';
  const tail = extraNote ? ` ${extraNote}` : '';
  return `${weightAdj} ${typeLabel} (${sw.actuationForce}g/${sw.bottomOutForce}g) with ${tonePhrase}, ${travelTag}, and ${cleanLubePhrase} in a ${housingSummary} build.${signalTag}${scoreTag}${tail}`.trim();
}

export function inferSoundFromMetrics(type: SwitchType, sig: AcousticSignature): SoundProfile {
  if (type === 'silent') return 'muted';
  if (type === 'clicky') return 'crisp';
  if (sig.thockBias >= 0.72 || sig.fundamentalHz <= 195) return 'thock';
  if (sig.fundamentalHz >= 275 || sig.bottomOutHz >= 780) return 'clack';
  if (sig.clickPresence >= 0.35) return 'marbly';
  return 'creamy';
}
