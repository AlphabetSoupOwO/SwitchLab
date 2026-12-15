import type { ProviderSample, ScrapedRepoRecord, SwitchProfile } from '../types/switch';
import { buildCanonicalSwitchKey, hasNoiseNaming } from './switchDuplicateKey';
import { scoreSwitchCandidate, type ScraperQualitySummary } from './switchScraperRank';

export interface CulledDuplicateEntry {
  rawId: string;
  rawName: string;
  brand: string;
  origin: SwitchProfile['sourceOrigin'];
  scraper: ScraperQualitySummary;
  inheritedAssets: string[];
}

export interface DuplicateClusterInfo {
  canonicalKey: string;
  winnerId: string;
  winnerName: string;
  winnerScraper: ScraperQualitySummary;
  culled: CulledDuplicateEntry[];
}

export interface DedupeCatalogResult {
  switches: SwitchProfile[];
  rawCount: number;
  culledCount: number;
  clusterByWinnerId: Map<string, DuplicateClusterInfo>;
  clusters: DuplicateClusterInfo[];
  idRedirectMap: Map<string, string>;
}

function mergeProviders(winner: SwitchProfile, losers: SwitchProfile[]): { providers: ProviderSample[]; audioMerged: boolean } {
  const out = [...winner.providers];
  let audioMerged = false;
  for (const loser of losers) {
    for (const p of loser.providers) {
      const existingIdx = out.findIndex((x) => x.providerId === p.providerId);
      if (existingIdx < 0) {
        out.push(p);
        if (p.audioUrl) audioMerged = true;
      } else if (!out[existingIdx].audioUrl && p.audioUrl) {
        out[existingIdx] = { ...out[existingIdx], audioUrl: p.audioUrl, upAudioUrl: p.upAudioUrl ?? out[existingIdx].upAudioUrl };
        audioMerged = true;
      }
    }
  }
  return { providers: out, audioMerged };
}

function mergeRepos(winner: SwitchProfile, losers: SwitchProfile[]): ScrapedRepoRecord[] {
  const repos = [...(winner.scrapedMetadata?.sourceRepos || [])];
  for (const loser of losers) {
    for (const r of loser.scrapedMetadata?.sourceRepos || []) {
      if (!repos.some((x) => x.sourceId === r.sourceId && x.filePath === r.filePath)) {
        repos.push(r);
      }
    }
  }
  return repos;
}

export function cullDuplicateSwitches(rawSwitches: SwitchProfile[]): DedupeCatalogResult {
  const grouped = new Map<string, Array<{ sw: SwitchProfile; rank: ScraperQualitySummary }>>();
  for (const sw of rawSwitches) {
    const key = buildCanonicalSwitchKey(sw);
    const list = grouped.get(key) || [];
    list.push({ sw, rank: scoreSwitchCandidate(sw) });
    grouped.set(key, list);
  }

  const switches: SwitchProfile[] = [];
  const clusterByWinnerId = new Map<string, DuplicateClusterInfo>();
  const clusters: DuplicateClusterInfo[] = [];
  const idRedirectMap = new Map<string, string>();
  let culledCount = 0;

  for (const [canonicalKey, entries] of grouped.entries()) {
    entries.sort((a, b) => b.rank.score - a.rank.score);
    const [best, ...rest] = entries;
    const winner = best.sw;
    idRedirectMap.set(winner.id, winner.id);

    if (rest.length === 0) {
      switches.push(winner);
      continue;
    }

    culledCount += rest.length;
    const losers = rest.map((r) => r.sw);
    const { providers } = mergeProviders(winner, losers);
    const mergedRepos = mergeRepos(winner, losers);
    const bestMeasuredLoser = losers.find((l) => l.scrapedMetadata?.csvSourceFormat === 'csv-measured' && (l.scrapedMetadata.csvPointCount || 0) >= 6);
    const bestAudioLoser = losers.find((l) => l.audioAnalyzed && l.acousticTelemetry);
    const bestScoreLoser = losers.find((l) => l.scrapedMetadata?.scorecardBreakdown?.length || l.communityScore);
    const bestPolymerLoser = losers.find((l) => l.stemMaterial !== 'Unspecified' && l.bottomHousing !== 'Unspecified');

    const winnerHasCsv = winner.scrapedMetadata?.csvSourceFormat === 'csv-measured';
    const useLoserCurve = !winnerHasCsv && winner.sourceOrigin !== 'curated' && Boolean(bestMeasuredLoser);
    const useLoserAudio = !winner.audioAnalyzed && Boolean(bestAudioLoser);
    const cleanCandidate = hasNoiseNaming(winner.name)
      ? losers.find((l) => !hasNoiseNaming(l.name) && l.name.length >= 4)
      : undefined;
    const displayName = cleanCandidate ? cleanCandidate.name : winner.name;
    const displayBrand = cleanCandidate && cleanCandidate.brand ? cleanCandidate.brand : winner.brand;

    const mergedWinner: SwitchProfile = {
      ...winner,
      name: displayName,
      brand: displayBrand,
      providers,
      stemMaterial: winner.stemMaterial === 'Unspecified' && bestPolymerLoser ? bestPolymerLoser.stemMaterial : winner.stemMaterial,
      topHousing: winner.topHousing === 'Unspecified' && bestPolymerLoser ? bestPolymerLoser.topHousing : winner.topHousing,
      bottomHousing: winner.bottomHousing === 'Unspecified' && bestPolymerLoser ? bestPolymerLoser.bottomHousing : winner.bottomHousing,
      communityScore: winner.communityScore ?? bestScoreLoser?.communityScore,
      forceCurve: useLoserCurve && bestMeasuredLoser ? bestMeasuredLoser.forceCurve : winner.forceCurve,
      audioAnalyzed: winner.audioAnalyzed || Boolean(bestAudioLoser?.audioAnalyzed),
      acousticSignature: useLoserAudio && bestAudioLoser ? bestAudioLoser.acousticSignature : winner.acousticSignature,
      acousticTelemetry: winner.acousticTelemetry ?? bestAudioLoser?.acousticTelemetry,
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

    const culledEntries: CulledDuplicateEntry[] = rest.map(({ sw: loser, rank }) => {
      idRedirectMap.set(loser.id, winner.id);
      const inheritedAssets: string[] = [];
      if (loser.providers.some((p) => Boolean(p.audioUrl))) inheritedAssets.push('Audio sample');
      if (loser.id === bestMeasuredLoser?.id && useLoserCurve) inheritedAssets.push('Measured CSV');
      if (loser.id === bestAudioLoser?.id && useLoserAudio) inheritedAssets.push('WAV telemetry');
      if (loser.id === bestScoreLoser?.id && !winner.communityScore && loser.communityScore) inheritedAssets.push('Scorecard');
      return { rawId: loser.id, rawName: loser.name, brand: loser.brand, origin: loser.sourceOrigin, scraper: rank, inheritedAssets };
    });

    const cluster: DuplicateClusterInfo = {
      canonicalKey,
      winnerId: winner.id,
      winnerName: displayName,
      winnerScraper: best.rank,
      culled: culledEntries,
    };
    clusterByWinnerId.set(winner.id, cluster);
    clusters.push(cluster);
    switches.push(mergedWinner);
  }

  clusters.sort((a, b) => b.culled.length - a.culled.length || a.winnerName.localeCompare(b.winnerName));
  return { switches, rawCount: rawSwitches.length, culledCount, clusterByWinnerId, clusters, idRedirectMap };
}
