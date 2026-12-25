import type { ProviderSample, ScrapedRepoRecord, SwitchDerivedRatings, SwitchProfile } from '../types/switch';
import { buildAutonomousDescription, computeDerivedRatings } from './switchProfiler';
import { collectMergedVariantSpecs } from './switchVariants';

const GENERIC_STEMS = new Set(['', 'unspecified', 'pom']);
const GENERIC_TOPS = new Set(['', 'unspecified', 'polycarbonate']);
const GENERIC_BOTS = new Set(['', 'unspecified', 'standard nylon']);
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const hasSpecificPolymer = (val: string | undefined, generics: Set<string>) =>
  !generics.has((val || '').trim().toLowerCase());

function pickBestPolymerDonor(
  losers: SwitchProfile[],
  field: 'stemMaterial' | 'topHousing' | 'bottomHousing',
  generics: Set<string>
): SwitchProfile | undefined {
  const candidates = losers.filter((l) => hasSpecificPolymer(l[field], generics));
  if (candidates.length === 0) return undefined;
  candidates.sort((a, b) => {
    const aDb = a.sourceOrigin === 'scraped-switchdb' ? 1 : 0;
    const bDb = b.sourceOrigin === 'scraped-switchdb' ? 1 : 0;
    if (aDb !== bDb) return bDb - aDb;
    return a.id.localeCompare(b.id);
  });
  return candidates[0];
}

export function mergeClusterProviders(
  winner: SwitchProfile,
  losers: SwitchProfile[]
): { providers: ProviderSample[]; audioDonorIds: Set<string> } {
  const out = [...winner.providers];
  const audioDonorIds = new Set<string>();
  for (const loser of losers) {
    for (const p of loser.providers) {
      const idx = out.findIndex((x) => x.providerId === p.providerId);
      if (idx < 0) {
        out.push(p);
        if (p.audioUrl || p.upAudioUrl) audioDonorIds.add(loser.id);
      } else if ((!out[idx].audioUrl && p.audioUrl) || (!out[idx].upAudioUrl && p.upAudioUrl)) {
        out[idx] = {
          ...out[idx],
          audioUrl: out[idx].audioUrl || p.audioUrl,
          upAudioUrl: out[idx].upAudioUrl || p.upAudioUrl,
        };
        audioDonorIds.add(loser.id);
      }
    }
  }
  return { providers: out, audioDonorIds };
}

export function mergeClusterRepos(winner: SwitchProfile, losers: SwitchProfile[]): ScrapedRepoRecord[] {
  const repos = [...(winner.scrapedMetadata?.sourceRepos || [])];
  for (const loser of losers) {
    for (const r of loser.scrapedMetadata?.sourceRepos || []) {
      if (!repos.some((x) => x.sourceId === r.sourceId && x.filePath === r.filePath)) repos.push(r);
    }
  }
  return repos;
}

function mergeRawSpecFields(winner: SwitchProfile, losers: SwitchProfile[]): {
  fields: Record<string, string | number | boolean> | undefined;
  donorIds: Set<string>;
} {
  const base = winner.scrapedMetadata?.rawSpecFields;
  const out: Record<string, string | number | boolean> = base ? { ...base } : {};
  const donorIds = new Set<string>();
  for (const loser of losers) {
    const incoming = loser.scrapedMetadata?.rawSpecFields;
    if (!incoming) continue;
    for (const [k, v] of Object.entries(incoming)) {
      if (UNSAFE_KEYS.has(k) || k in out || v === undefined || v === null || v === '') continue;
      out[k] = v;
      donorIds.add(loser.id);
    }
  }
  return { fields: Object.keys(out).length > 0 ? out : undefined, donorIds };
}

export function buildMergedWinner(
  winner: SwitchProfile,
  losers: SwitchProfile[],
  displayName: string,
  displayBrand: string
) {
  const winnerIsCurated = winner.sourceOrigin === 'curated';
  const { providers, audioDonorIds } = mergeClusterProviders(winner, losers);
  const mergedRepos = mergeClusterRepos(winner, losers);
  const { fields: mergedRawSpecFields, donorIds: rawSpecDonorIds } = mergeRawSpecFields(winner, losers);

  const csvLosers = losers
    .filter((l) => l.scrapedMetadata?.csvSourceFormat === 'csv-measured' && (l.scrapedMetadata.csvPointCount || 0) >= 6)
    .sort((a, b) =>
      (b.scrapedMetadata?.csvPointCount || 0) - (a.scrapedMetadata?.csvPointCount || 0) ||
      b.forceCurve.length - a.forceCurve.length ||
      a.id.localeCompare(b.id)
    );
  const bestMeasuredLoser = csvLosers[0];

  const audioLosers = losers
    .filter((l) => l.audioAnalyzed && l.acousticTelemetry)
    .sort((a, b) => {
      const aDual = a.providers.some((p) => Boolean(p.upAudioUrl)) ? 1 : 0;
      const bDual = b.providers.some((p) => Boolean(p.upAudioUrl)) ? 1 : 0;
      if (aDual !== bDual) return bDual - aDual;
      const aHasUrl = a.providers.some((p) => Boolean(p.audioUrl)) ? 1 : 0;
      const bHasUrl = b.providers.some((p) => Boolean(p.audioUrl)) ? 1 : 0;
      if (aHasUrl !== bHasUrl) return bHasUrl - aHasUrl;
      return a.id.localeCompare(b.id);
    });
  const bestAudioLoser = audioLosers[0];

  const scoreLosers = losers
    .filter((l) => l.scrapedMetadata?.scorecardBreakdown?.length || l.communityScore !== undefined)
    .sort((a, b) =>
      (b.scrapedMetadata?.scorecardBreakdown?.length || 0) - (a.scrapedMetadata?.scorecardBreakdown?.length || 0) ||
      (b.communityScore !== undefined ? 1 : 0) - (a.communityScore !== undefined ? 1 : 0) ||
      a.id.localeCompare(b.id)
    );
  const bestScoreLoser = scoreLosers[0];

  const winnerCsvPts = winner.scrapedMetadata?.csvSourceFormat === 'csv-measured'
    ? (winner.scrapedMetadata.csvPointCount || 0)
    : 0;
  const winnerHasCsv = winnerCsvPts >= 6;
  const useLoserCurve = !winnerIsCurated && !winnerHasCsv && Boolean(bestMeasuredLoser);
  const useLoserAudio = !winnerIsCurated && !winner.audioAnalyzed && Boolean(bestAudioLoser);

  const polymerDonorIds = new Set<string>();
  let stemMaterial = winner.stemMaterial;
  let topHousing = winner.topHousing;
  let bottomHousing = winner.bottomHousing;

  if (!winnerIsCurated) {
    if (!hasSpecificPolymer(winner.stemMaterial, GENERIC_STEMS)) {
      const donor = pickBestPolymerDonor(losers, 'stemMaterial', GENERIC_STEMS);
      if (donor) {
        stemMaterial = donor.stemMaterial;
        polymerDonorIds.add(donor.id);
      }
    }
    if (!hasSpecificPolymer(winner.topHousing, GENERIC_TOPS)) {
      const donor = pickBestPolymerDonor(losers, 'topHousing', GENERIC_TOPS);
      if (donor) {
        topHousing = donor.topHousing;
        polymerDonorIds.add(donor.id);
      }
    }
    if (!hasSpecificPolymer(winner.bottomHousing, GENERIC_BOTS)) {
      const donor = pickBestPolymerDonor(losers, 'bottomHousing', GENERIC_BOTS);
      if (donor) {
        bottomHousing = donor.bottomHousing;
        polymerDonorIds.add(donor.id);
      }
    }
  }

  const didInheritScore = !winnerIsCurated && winner.communityScore === undefined && bestScoreLoser?.communityScore !== undefined;
  const didInheritBreakdown = !winnerIsCurated && !winner.scrapedMetadata?.scorecardBreakdown?.length && Boolean(bestScoreLoser?.scrapedMetadata?.scorecardBreakdown?.length);
  const mergedAudioPackAssets = winner.scrapedMetadata?.audioPackAssets ?? losers.find((l) => Boolean(l.scrapedMetadata?.audioPackAssets))?.scrapedMetadata?.audioPackAssets;
  const mergedVariants = collectMergedVariantSpecs(winner, losers);

  const baseMerged: SwitchProfile = {
    ...winner,
    name: winnerIsCurated ? winner.name : displayName,
    brand: winnerIsCurated ? winner.brand : displayBrand,
    providers,
    stemMaterial,
    topHousing,
    bottomHousing,
    factoryLubed: winnerIsCurated ? winner.factoryLubed : winner.factoryLubed || losers.some((l) => Boolean(l.factoryLubed)),
    mergedVariants,
    type: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.type : winner.type,
    actuationForce: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.actuationForce : winner.actuationForce,
    bottomOutForce: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.bottomOutForce : winner.bottomOutForce,
    preTravel: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.preTravel : winner.preTravel,
    totalTravel: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.totalTravel : winner.totalTravel,
    communityScore: winnerIsCurated ? winner.communityScore : (winner.communityScore ?? bestScoreLoser?.communityScore),
    forceCurve: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.forceCurve : winner.forceCurve,
    audioAnalyzed: winnerIsCurated ? winner.audioAnalyzed : winner.audioAnalyzed || useLoserAudio,
    acousticSignature: useLoserAudio && bestAudioLoser ? bestAudioLoser.acousticSignature : winner.acousticSignature,
    acousticTelemetry: useLoserAudio && bestAudioLoser ? bestAudioLoser.acousticTelemetry : winner.acousticTelemetry,
    soundProfile: useLoserAudio && bestAudioLoser ? bestAudioLoser.soundProfile : winner.soundProfile,
    scrapedMetadata: {
      ...(winner.scrapedMetadata || {}),
      sourceRepos: mergedRepos,
      rawSpecFields: mergedRawSpecFields,
      audioPackAssets: mergedAudioPackAssets,
      scorecardBreakdown: winner.scrapedMetadata?.scorecardBreakdown?.length
        ? winner.scrapedMetadata.scorecardBreakdown
        : didInheritBreakdown
          ? bestScoreLoser?.scrapedMetadata?.scorecardBreakdown
          : winner.scrapedMetadata?.scorecardBreakdown,
      csvPointCount: winnerHasCsv
        ? winner.scrapedMetadata?.csvPointCount
        : useLoserCurve
          ? bestMeasuredLoser?.scrapedMetadata?.csvPointCount
          : winner.scrapedMetadata?.csvPointCount,
      csvSourceFormat: winnerHasCsv
        ? 'csv-measured'
        : useLoserCurve
          ? bestMeasuredLoser?.scrapedMetadata?.csvSourceFormat
          : winner.scrapedMetadata?.csvSourceFormat,
    },
  };

  const didMergeLube = (mergedVariants?.factoryLubedOptions.length ?? 0) > 1;
  const didInherit = useLoserCurve || useLoserAudio || polymerDonorIds.size > 0 || didInheritScore || didInheritBreakdown || didMergeLube;
  let mergedWinner = baseMerged;
  if (didInherit && !winnerIsCurated) {
    const ratingSource: SwitchDerivedRatings['source'] | undefined = baseMerged.audioAnalyzed
      ? 'audio-waveform'
      : baseMerged.communityScore !== undefined
        ? 'scorecard'
        : baseMerged.scrapedMetadata?.csvSourceFormat === 'csv-measured' && (baseMerged.scrapedMetadata?.csvPointCount || 0) >= 6
          ? 'force-curve'
          : undefined;
    mergedWinner = {
      ...baseMerged,
      ratings: computeDerivedRatings(baseMerged, ratingSource),
      description: buildAutonomousDescription(baseMerged),
    };
  }

  return {
    mergedWinner,
    bestMeasuredLoser,
    bestAudioLoser,
    bestScoreLoser,
    useLoserCurve,
    useLoserAudio,
    didInheritScore: didInheritScore || didInheritBreakdown,
    audioDonorIds,
    polymerDonorIds,
    rawSpecDonorIds,
  };
}
