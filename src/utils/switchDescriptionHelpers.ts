import type { ForceCurvePoint, SwitchProfile } from '../types/switch';
import { findTactileBumpMetrics } from './curveSanitizer.ts';

export type DescriptionSwitchInput = Pick<
  SwitchProfile,
  | 'name' | 'type' | 'soundProfile' | 'actuationForce' | 'bottomOutForce'
  | 'preTravel' | 'totalTravel' | 'stemMaterial' | 'topHousing' | 'bottomHousing'
  | 'factoryLubed' | 'acousticSignature'
> & Partial<Pick<SwitchProfile, 'id' | 'audioAnalyzed' | 'communityScore' | 'forceCurve' | 'scrapedMetadata' | 'sourceOrigin' | 'mergedVariants'>>;

const LEGACY_SCRAPE_DESC = /^(Scraped |Community specification|Scored review|Measured switch|Real sound-pack|Imported public)/i;
const LEGACY_AUTO_TEMPLATE = /^(Feather-light|Nimble light-weight|Balanced mid-weight|Firm, cushioned)\s+.+\(\d+g\/\d+g\)\s+with\b/i;

export function isLegacyAutoDescription(desc?: string): boolean {
  if (!desc) return true;
  const trimmed = desc.trim();
  if (trimmed.length <= 18) return true;
  return LEGACY_SCRAPE_DESC.test(trimmed) || LEGACY_AUTO_TEMPLATE.test(trimmed);
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const UNKNOWN_POLYMER_RE = /^(unspecified|unknown|n\/a|none|-|\?)$/i;

export function humanizePolymer(value?: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || UNKNOWN_POLYMER_RE.test(trimmed)) return null;
  return trimmed
    .replace(/NylonPA66/gi, 'PA66 nylon')
    .replace(/\bNylon\s+PA66\b/gi, 'PA66 nylon')
    .replace(/ProprietaryInk/gi, 'ink-blend')
    .replace(/ReinforcedNylon/gi, 'reinforced nylon')
    .replace(/ClearPlastic/gi, 'clear polymer')
    .replace(/Ink Proprietary Polymer/gi, 'ink-blend')
    .replace(/Proprietary Nylon Blend/gi, 'nylon blend')
    .replace(/Standard Nylon/gi, 'nylon')
    .replace(/Clear Polycarbonate/gi, 'clear PC')
    .replace(/\bPolycarbonate\b/gi, 'PC')
    .replace(/\bMilky Nylon\b/gi, 'milky nylon')
    .replace(/\bInk Housing\b/gi, 'ink housing')
    .replace(/\bInk Nylon\b/gi, 'ink nylon')
    .replace(/\bPA66 Nylon\b/gi, 'PA66 nylon')
    .replace(/\bPA12 Nylon\b/gi, 'PA12 nylon')
    .replace(/\bModified PA66\b/gi, 'modified PA66')
    .replace(/\bNylon Blend\b/gi, 'nylon blend')
    .replace(/\bNylon\b/g, 'nylon')
    .replace(/\bHalo True Long-Pole POM\b/gi, 'long-pole POM')
    .replace(/\bLong-Pole POM\b/gi, 'long-pole POM')
    .replace(/\bUPE Long-Pole\b/gi, 'long-pole UPE')
    .replace(/\bPOM Box Stem\b/gi, 'box POM')
    .replace(/\bPOM Click Jacket\b/gi, 'POM')
    .replace(/\bTPE-Dampened POM\b/gi, 'dampened POM')
    .replace(/\bDampened POM\b/gi, 'dampened POM')
    .replace(/\bSelf-Lubricating POM\b/gi, 'self-lubricating POM')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatBuildPhrase(sw: Pick<SwitchProfile, 'stemMaterial' | 'topHousing' | 'bottomHousing'>): string | null {
  const stem = humanizePolymer(sw.stemMaterial);
  const top = humanizePolymer(sw.topHousing);
  const bot = humanizePolymer(sw.bottomHousing);

  if (top && bot) {
    const stemLow = (stem || '').toLowerCase();
    const topLow = top.toLowerCase();
    const botLow = bot.toLowerCase();
    if (topLow === botLow) {
      if (stemLow === topLow) return `full-${bot}`;
      if (stem && !['pom', 'clear polymer'].includes(stemLow)) return `${stem}/all-${bot}`;
      return `all-${bot}`;
    }
    return `${top} over ${bot}`;
  }
  if (bot) return `${bot} bottom`;
  if (top) return `${top} top`;
  if (stem && stem.toLowerCase() !== 'clear polymer') return `${stem} stem`;
  return null;
}

export interface ScorecardCue {
  phrase: string;
  polarity: 'positive' | 'caution';
}

function choose<T>(arr: readonly T[], seed: number): T {
  return arr[(seed >>> 0) % arr.length];
}

export function extractScorecardCue(sw: DescriptionSwitchInput, seed = 0): ScorecardCue | null {
  const breakdown = sw.scrapedMetadata?.scorecardBreakdown;
  if (!Array.isArray(breakdown) || breakdown.length === 0) return null;

  const findRatio = (re: RegExp): number | null => {
    const entry = breakdown.find((e) => re.test(e.metric) && typeof e.max === 'number' && e.max > 0);
    return entry && typeof entry.max === 'number' ? entry.value / entry.max : null;
  };

  const wobble = findRatio(/wobble/i);
  const pushFeel = findRatio(/push\s*feel/i);
  const sound = findRatio(/^sound$/i);

  const candidates: Array<{ score: number; cue: ScorecardCue }> = [];
  if (wobble !== null && wobble >= 0.84) {
    candidates.push({
      score: (wobble - 0.8) * 2.2,
      cue: { phrase: choose(['tight wobble score', 'low-wobble review score', 'solid stem stability score'], seed), polarity: 'positive' },
    });
  } else if (wobble !== null && wobble <= 0.56) {
    candidates.push({
      score: (0.6 - wobble) * 2.0,
      cue: { phrase: choose(['looser wobble on reviews', 'more stem play on reviews'], seed), polarity: 'caution' },
    });
  }
  if (pushFeel !== null && pushFeel >= 0.86) {
    candidates.push({
      score: (pushFeel - 0.8) * 2.0,
      cue: { phrase: choose(['high push-feel review score', 'strong push-feel marks'], seed), polarity: 'positive' },
    });
  } else if (pushFeel !== null && pushFeel <= 0.58) {
    candidates.push({
      score: (0.62 - pushFeel) * 1.8,
      cue: { phrase: 'mixed push-feel review score', polarity: 'caution' },
    });
  }
  if (sound !== null && sound >= 0.8) {
    candidates.push({
      score: (sound - 0.72) * 1.8,
      cue: { phrase: choose(['standout sound review score', 'strong sound review marks'], seed), polarity: 'positive' },
    });
  } else if (sound !== null && sound <= 0.45) {
    candidates.push({
      score: (0.52 - sound) * 1.7,
      cue: { phrase: 'lower sound review score', polarity: 'caution' },
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].cue;
}

export function detectMeasuredTactileShape(
  isMeasuredCsv: boolean,
  forceCurve?: ForceCurvePoint[]
): 'p-bump' | 'd-bump' | null {
  if (!isMeasuredCsv || !Array.isArray(forceCurve) || forceCurve.length < 6) return null;
  const maxMm = forceCurve[forceCurve.length - 1]?.mm ?? 4;
  const bump = findTactileBumpMetrics(forceCurve, maxMm);
  if (bump.dropPct < 10) return null;
  return bump.dropPct >= 20 ? 'p-bump' : 'd-bump';
}
