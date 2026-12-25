import type { AcousticSignature, SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import {
  type DescriptionSwitchInput,
  detectMeasuredTactileShape,
  extractScorecardCue,
  formatBuildPhrase,
  hashSeed,
} from './switchDescriptionHelpers.ts';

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

function pick<T>(arr: readonly T[], seed: number): T {
  return arr[(seed >>> 0) % arr.length];
}

function getWeightWord(bottomOutForce: number, seed: number): string {
  if (bottomOutForce <= 50) return pick(['Feather-light', 'Airy light'], seed);
  if (bottomOutForce <= 58) return pick(['Light', 'Nimble'], seed);
  if (bottomOutForce <= 65) return pick(['Balanced', 'Mid-weight'], seed);
  if (bottomOutForce <= 74) return pick(['Firm', 'Substantial'], seed);
  return pick(['Heavy', 'Stiff'], seed);
}

function getSoundNoun(
  sw: Pick<DescriptionSwitchInput, 'type' | 'soundProfile' | 'audioAnalyzed'>,
  isClickBar: boolean,
  seed: number
): string {
  const analyzed = Boolean(sw.audioAnalyzed);
  if (sw.soundProfile === 'thock') {
    return analyzed
      ? pick(['deep thocky bottom-out', 'warm low-end thock'], seed)
      : pick(['warm thock-leaning tone', 'deeper low-end character'], seed);
  }
  if (sw.soundProfile === 'clack') {
    return analyzed
      ? pick(['focused mid-high clack', 'crisp woody clack'], seed)
      : pick(['focused clack-leaning tone', 'bright mid-high edge'], seed);
  }
  if (sw.soundProfile === 'marbly') {
    return pick(['poppy marbly character', 'rounded marble-like snap'], seed);
  }
  if (sw.soundProfile === 'crisp') {
    if (sw.type === 'clicky') {
      return isClickBar
        ? pick(['sharp dual-click pop', 'snappy bar-driven pop'], seed)
        : pick(['bright treble snap', 'crisp top-end click'], seed);
    }
    return pick(['bright upper snap', 'crisp lively top-out'], seed);
  }
  if (sw.soundProfile === 'muted') {
    return pick(['soft cushioned impact', 'quiet muffled thud'], seed);
  }
  return pick(['rounded creamy profile', 'smooth everyday tone'], seed);
}

export function buildAutonomousDescription(sw: DescriptionSwitchInput, extraNote?: string): string {
  const seed = hashSeed(sw.id || sw.name || 'switch');
  const nameLow = (sw.name || '').toLowerCase();
  const stemLow = (sw.stemMaterial || '').toLowerCase();
  const isHe = /\bhe\b|magnetic|hall[- ]?effect|lekker/.test(nameLow);
  const isClickBar = sw.type === 'clicky' && /box|bar|clickiez/.test(nameLow);
  const isMeasuredCsv = sw.scrapedMetadata?.csvSourceFormat === 'csv-measured';
  const explicitLongPole = /long[- ]?pole|\blp\b/.test(stemLow) || /long[- ]?pole/.test(nameLow);
  const isShortTravel = sw.totalTravel <= 3.65;
  const isEarlyTrigger = sw.preTravel <= 1.55;
  const isDeepTravel = sw.totalTravel >= 4.15;

  const weight = getWeightWord(sw.bottomOutForce, seed);
  const sound = getSoundNoun(sw, isClickBar, seed >>> 3);
  const build = formatBuildPhrase(sw);
  const scorecard = extractScorecardCue(sw, seed >>> 5);
  const tactileShape = sw.type === 'tactile' ? detectMeasuredTactileShape(isMeasuredCsv, sw.forceCurve) : null;
  const travelTag = explicitLongPole ? 'long-pole' : isShortTravel ? 'short-travel' : isEarlyTrigger ? 'early-trigger' : isDeepTravel ? 'deep-travel' : '';

  let kind: string;
  if (isHe) {
    kind = isEarlyTrigger ? 'early-trigger Hall-Effect linear' : 'magnetic Hall-Effect linear';
  } else if (sw.type === 'clicky') {
    kind = isClickBar ? 'click-bar clicky' : 'click-jacket clicky';
  } else if (sw.type === 'tactile') {
    const shapePrefix = tactileShape === 'p-bump' ? 'P-bump ' : tactileShape === 'd-bump' ? 'D-bump ' : '';
    kind = `${travelTag ? `${travelTag} ` : ''}${shapePrefix}tactile`;
  } else if (sw.type === 'silent') {
    kind = 'dampened silent';
  } else {
    kind = `${travelTag ? `${travelTag} ` : ''}linear`;
  }

  const lubeSet = sw.mergedVariants?.factoryLubedOptions;
  const hasBothLubes = Boolean(lubeSet && lubeSet.includes(true) && lubeSet.includes(false));
  const lubeTag = isHe
    ? 'contactless'
    : hasBothLubes
      ? ''
      : sw.factoryLubed
        ? 'factory-lubed'
        : isMeasuredCsv || sw.acousticSignature.scratchFactor >= 0.25
          ? 'dry'
          : '';

  const leadHasLube = Boolean(lubeTag) && (seed & 1) === 1;
  const lead = leadHasLube ? `${weight} ${lubeTag} ${kind}` : `${weight} ${kind}`;
  const buildPart = build ? ` in ${build}` : '';
  const tailFeel = isHe
    ? 'contactless glide'
    : hasBothLubes
      ? 'dry & lubed options'
      : sw.factoryLubed
        ? 'factory-lubed feel'
        : 'dry stock feel';
  let sentence: string;

  if (scorecard) {
    sentence = `${lead}${buildPart} with a ${sound}; ${scorecard.phrase}.`;
  } else if (sw.audioAnalyzed) {
    sentence = `${lead}${buildPart} with a ${sound} from analyzed audio.`;
  } else if (build && !leadHasLube) {
    sentence = `${lead}${buildPart} with a ${sound} and ${tailFeel}.`;
  } else if (build) {
    sentence = `${lead}${buildPart} with a ${sound}.`;
  } else if (isMeasuredCsv) {
    sentence = leadHasLube
      ? `${lead} with a ${sound} and a measured force curve.`
      : `${lead} with a ${sound}, ${tailFeel}, and measured curve.`;
  } else {
    sentence = leadHasLube
      ? `${lead} with a ${sound}.`
      : `${lead} with a ${sound} and ${tailFeel}.`;
  }

  const cleaned = sentence.replace(/\s+/g, ' ').replace(/\s+([.,;])/g, '$1').trim();
  return extraNote ? `${cleaned} ${extraNote.trim()}` : cleaned;
}

export function inferSoundFromMetrics(type: SwitchType, sig: AcousticSignature): SoundProfile {
  if (type === 'silent') return 'muted';
  if (type === 'clicky') return 'crisp';
  if (sig.thockBias >= 0.72 || sig.fundamentalHz <= 195) return 'thock';
  if (sig.fundamentalHz >= 275 || sig.bottomOutHz >= 780) return 'clack';
  if (sig.clickPresence >= 0.35) return 'marbly';
  return 'creamy';
}
