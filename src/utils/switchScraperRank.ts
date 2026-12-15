import type { SwitchProfile } from '../types/switch';
import { hasNoiseNaming } from './switchDuplicateKey';

export interface ScraperQualitySummary {
  id: string;
  label: string;
  score: number;
  reasons: string[];
}

const SOURCE_LABELS: Record<string, string> = {
  curated: 'Curated Ref',
  imported: 'Imported Pack',
  'theremingoat-scores': 'ThereminGoat Score',
  theremingoat: 'ThereminGoat CSV',
  switchdb: 'SwitchDB Specs',
  'switchesdb-curves': 'SwitchesDB CSV',
  'keyboard-builder': 'Keyboard Builder',
  klinkmac: 'KlinkMac WAV',
  monkeysounds: 'MonkeySounds WAV',
  mechvibes: 'Mechvibes Pack',
  mechsim: 'MechSim Pack',
  wayclick: 'Wayclick Pack',
};

const SOURCE_AUTHORITY: Record<string, number> = {
  curated: 14,
  imported: 12,
  'theremingoat-scores': 9,
  theremingoat: 9,
  'switchesdb-curves': 8,
  switchdb: 8,
  'keyboard-builder': 6,
  klinkmac: 5.5,
  monkeysounds: 5,
  mechvibes: 4.5,
  mechsim: 3.5,
  wayclick: 3,
};

function originToSourceId(origin: SwitchProfile['sourceOrigin']): string {
  if (origin === 'curated') return 'curated';
  if (origin === 'imported') return 'imported';
  if (origin === 'scraped-switchesdb') return 'switchesdb-curves';
  if (origin === 'scraped-keyboardbuilder') return 'keyboard-builder';
  return origin.replace(/^scraped-/, '');
}

function pickBestRepoId(sw: SwitchProfile): string {
  if (sw.sourceOrigin === 'curated') return 'curated';
  if (sw.sourceOrigin === 'imported') return 'imported';

  const repoIds = sw.scrapedMetadata?.sourceRepos?.map((r) => r.sourceId) || [];
  const fallback = originToSourceId(sw.sourceOrigin);
  if (repoIds.length === 0) return fallback;

  const hasCsv = sw.scrapedMetadata?.csvSourceFormat === 'csv-measured';
  const hasScorecard = Boolean(sw.scrapedMetadata?.scorecardBreakdown?.length || sw.communityScore);
  const hasWav = Boolean(sw.audioAnalyzed || sw.providers.some((p) => Boolean(p.audioUrl)));

  let bestId = repoIds[0] || fallback;
  let bestWeight = -1;
  for (const id of repoIds) {
    let w = SOURCE_AUTHORITY[id] ?? 2;
    if (hasCsv && (id === 'switchesdb-curves' || id === 'theremingoat')) w += 12;
    if (hasScorecard && id === 'theremingoat-scores') w += 9;
    if (hasWav && (id === 'klinkmac' || id === 'monkeysounds' || id === 'mechvibes' || id === 'mechsim' || id === 'wayclick')) w += 8;
    if (id === 'switchdb' && sw.stemMaterial !== 'Unspecified') w += 5;
    if (w > bestWeight) {
      bestWeight = w;
      bestId = id;
    }
  }
  return bestId;
}

export function formatScraperLabel(sourceId: string): string {
  return SOURCE_LABELS[sourceId] || sourceId;
}

export function scoreSwitchCandidate(sw: SwitchProfile): ScraperQualitySummary {
  const reasons: string[] = [];
  const bestId = pickBestRepoId(sw);
  let score = SOURCE_AUTHORITY[bestId] ?? 3;

  if (sw.sourceOrigin === 'curated') {
    score += 36;
    reasons.push('Curated reference');
  } else if (sw.sourceOrigin === 'imported') {
    score += 32;
    reasons.push('Imported pack');
  }

  const csvPts = sw.scrapedMetadata?.csvPointCount || 0;
  if (sw.scrapedMetadata?.csvSourceFormat === 'csv-measured' && csvPts >= 6) {
    score += 34 + Math.min(8, Math.floor(csvPts / 4));
    reasons.push(`Measured CSV (${csvPts} pts)`);
  }

  const hasAudio = sw.providers.some((p) => Boolean(p.audioUrl));
  const hasUpAudio = sw.providers.some((p) => Boolean(p.upAudioUrl));
  if (sw.audioAnalyzed) {
    score += 20;
    reasons.push('Analyzed WAV');
  }
  if (hasAudio) {
    score += hasUpAudio ? 18 : 14;
    reasons.push(hasUpAudio ? 'Dual-stroke audio' : 'Recorded audio');
  }

  if (sw.scrapedMetadata?.scorecardBreakdown?.length || sw.communityScore) {
    score += 18;
    reasons.push(sw.communityScore ? `Scorecard (${sw.communityScore})` : 'Scorecard');
  }

  const knownPolymers = [sw.stemMaterial, sw.topHousing, sw.bottomHousing].filter(
    (m) => m && !/unspecified|unknown/i.test(m)
  ).length;
  if (knownPolymers === 3) {
    score += 10;
    reasons.push('Full polymers');
  } else if (knownPolymers < 2) {
    score -= 6;
  }

  if (hasNoiseNaming(sw.name)) score -= 8;
  else score += 6;

  return {
    id: bestId,
    label: formatScraperLabel(bestId),
    score: Math.round(score * 10) / 10,
    reasons,
  };
}
