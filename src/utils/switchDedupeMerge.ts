import type { ProviderSample, ScrapedRepoRecord, SwitchDerivedRatings, SwitchProfile } from '../types/switch';
import { buildAutonomousDescription, computeDerivedRatings } from './switchProfiler';

const GENERIC_STEMS = new Set(['', 'unspecified', 'pom']);
const GENERIC_TOPS = new Set(['', 'unspecified', 'polycarbonate']);
const GENERIC_BOTS = new Set(['', 'unspecified', 'standard nylon']);

const hasSpecificPolymer = (val: string | undefined, generics: Set<string>) =>
  !generics.has((val || '').trim().toLowerCase());

export function mergeClusterProviders(winner: SwitchProfile, losers: SwitchProfile[]): ProviderSample[] {
  const out = [...winner.providers];
  for (const loser of losers) {
    for (const p of loser.providers) {
      const idx = out.findIndex((x) => x.providerId === p.providerId);
      if (idx < 0) {
        out.push(p);
      } else if ((!out[idx].audioUrl && p.audioUrl) || (!out[idx].upAudioUrl && p.upAudioUrl)) {
        out[idx] = {
          ...out[idx],
          audioUrl: out[idx].audioUrl || p.audioUrl,
          upAudioUrl: out[idx].upAudioUrl || p.upAudioUrl,
        };
      }
    }
  }
  return out;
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

export function buildMergedWinner(
  winner: SwitchProfile,
  losers: SwitchProfile[],
  displayName: string,
  displayBrand: string
) {
  const providers = mergeClusterProviders(winner, losers);
  const mergedRepos = mergeClusterRepos(winner, losers);
  const bestMeasuredLoser = losers.find((l) => l.scrapedMetadata?.csvSourceFormat === 'csv-measured' && (l.scrapedMetadata.csvPointCount || 0) >= 6);
  const bestAudioLoser = losers.find((l) => l.audioAnalyzed && l.acousticTelemetry);
  const bestScoreLoser = losers.find((l) => l.scrapedMetadata?.scorecardBreakdown?.length || l.communityScore);
  const bestPolymerLoser =
    losers.find((l) => l.sourceOrigin === 'scraped-switchdb' && hasSpecificPolymer(l.stemMaterial, GENERIC_STEMS)) ||
    losers.find((l) => hasSpecificPolymer(l.topHousing, GENERIC_TOPS) || hasSpecificPolymer(l.bottomHousing, GENERIC_BOTS));

  const winnerHasCsv = winner.scrapedMetadata?.csvSourceFormat === 'csv-measured';
  const useLoserCurve = !winnerHasCsv && winner.sourceOrigin !== 'curated' && Boolean(bestMeasuredLoser);
  const useLoserAudio = !winner.audioAnalyzed && Boolean(bestAudioLoser);
  const adoptSwitchDbPoly =
    winner.sourceOrigin !== 'curated' &&
    Boolean(bestPolymerLoser) &&
    (bestPolymerLoser?.sourceOrigin === 'scraped-switchdb' || !hasSpecificPolymer(winner.bottomHousing, GENERIC_BOTS));

  const stemMaterial = adoptSwitchDbPoly && bestPolymerLoser && hasSpecificPolymer(bestPolymerLoser.stemMaterial, GENERIC_STEMS)
    ? bestPolymerLoser.stemMaterial
    : winner.stemMaterial;
  const topHousing = adoptSwitchDbPoly && bestPolymerLoser && hasSpecificPolymer(bestPolymerLoser.topHousing, GENERIC_TOPS)
    ? bestPolymerLoser.topHousing
    : winner.topHousing;
  const bottomHousing = adoptSwitchDbPoly && bestPolymerLoser && hasSpecificPolymer(bestPolymerLoser.bottomHousing, GENERIC_BOTS)
    ? bestPolymerLoser.bottomHousing
    : winner.bottomHousing;

  const baseMerged: SwitchProfile = {
    ...winner,
    name: displayName,
    brand: displayBrand,
    providers,
    stemMaterial,
    topHousing,
    bottomHousing,
    factoryLubed: winner.factoryLubed || Boolean(bestPolymerLoser?.factoryLubed),
    type: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.type : winner.type,
    actuationForce: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.actuationForce : winner.actuationForce,
    bottomOutForce: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.bottomOutForce : winner.bottomOutForce,
    preTravel: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.preTravel : winner.preTravel,
    totalTravel: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.totalTravel : winner.totalTravel,
    communityScore: winner.communityScore ?? bestScoreLoser?.communityScore,
    forceCurve: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.forceCurve : winner.forceCurve,
    audioAnalyzed: winner.audioAnalyzed || Boolean(bestAudioLoser?.audioAnalyzed),
    acousticSignature: useLoserAudio && bestAudioLoser ? bestAudioLoser.acousticSignature : winner.acousticSignature,
    acousticTelemetry: winner.acousticTelemetry ?? bestAudioLoser?.acousticTelemetry,
    soundProfile: useLoserAudio && bestAudioLoser ? bestAudioLoser.soundProfile : winner.soundProfile,
    scrapedMetadata: {
      ...(winner.scrapedMetadata || {}),
      sourceRepos: mergedRepos,
      scorecardBreakdown: winner.scrapedMetadata?.scorecardBreakdown?.length
        ? winner.scrapedMetadata.scorecardBreakdown
        : bestScoreLoser?.scrapedMetadata?.scorecardBreakdown,
      csvPointCount: winner.scrapedMetadata?.csvPointCount ?? bestMeasuredLoser?.scrapedMetadata?.csvPointCount,
      csvSourceFormat: winnerHasCsv ? 'csv-measured' : bestMeasuredLoser?.scrapedMetadata?.csvSourceFormat ?? winner.scrapedMetadata?.csvSourceFormat,
    },
  };

  const didInherit = useLoserCurve || useLoserAudio || adoptSwitchDbPoly || (!winner.communityScore && Boolean(bestScoreLoser?.communityScore));
  let mergedWinner = baseMerged;
  if (didInherit && winner.sourceOrigin !== 'curated') {
    const ratingSource: SwitchDerivedRatings['source'] | undefined = baseMerged.audioAnalyzed
      ? 'audio-waveform'
      : baseMerged.communityScore
        ? 'scorecard'
        : baseMerged.scrapedMetadata?.csvSourceFormat === 'csv-measured'
          ? 'force-curve'
          : undefined;
    mergedWinner = {
      ...baseMerged,
      ratings: computeDerivedRatings(baseMerged, ratingSource),
      description: buildAutonomousDescription(baseMerged),
    };
  }

  return { mergedWinner, bestMeasuredLoser, bestAudioLoser, bestScoreLoser, useLoserCurve, useLoserAudio, adoptSwitchDbPoly };
}
