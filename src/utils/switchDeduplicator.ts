import type { SwitchProfile } from '../types/switch';
import { buildMergedWinner } from './switchDedupeMerge';
import { buildCanonicalSwitchKey, hasNoiseNaming } from './switchDuplicateKey';
import { compareDuplicateCandidates, scoreSwitchCandidate, type ScraperQualitySummary } from './switchScraperRank';
import { describePreservedSpecs, pickClusterDisplayName, summarizeMergedVariants } from './switchVariants';

export interface CulledDuplicateEntry {
  rawId: string;
  rawName: string;
  brand: string;
  origin: SwitchProfile['sourceOrigin'];
  scraper: ScraperQualitySummary;
  inheritedAssets: string[];
  preservedSpecs: string[];
}

export interface DuplicateClusterInfo {
  canonicalKey: string;
  winnerId: string;
  winnerName: string;
  winnerScraper: ScraperQualitySummary;
  variantSummary: string[];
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
    entries.sort(compareDuplicateCandidates);
    const [best, ...rest] = entries;
    const winner = best.sw;
    idRedirectMap.set(winner.id, winner.id);

    if (rest.length === 0) {
      switches.push(winner);
      continue;
    }

    culledCount += rest.length;
    const losers = rest.map((r) => r.sw);
    const { displayName, displayBrand } = pickClusterDisplayName(winner, losers, hasNoiseNaming);

    const {
      mergedWinner, bestMeasuredLoser, bestAudioLoser, bestScoreLoser,
      useLoserCurve, useLoserAudio, didInheritScore, audioDonorIds, polymerDonorIds, rawSpecDonorIds,
    } = buildMergedWinner(winner, losers, displayName, displayBrand);

    const culledEntries: CulledDuplicateEntry[] = rest.map(({ sw: loser, rank }) => {
      idRedirectMap.set(loser.id, winner.id);
      const inheritedAssets: string[] = [];
      if (audioDonorIds.has(loser.id)) inheritedAssets.push('Audio sample');
      if (loser.id === bestMeasuredLoser?.id && useLoserCurve) inheritedAssets.push('Measured CSV');
      if (loser.id === bestAudioLoser?.id && useLoserAudio) inheritedAssets.push('WAV telemetry');
      if (loser.id === bestScoreLoser?.id && didInheritScore) inheritedAssets.push('Scorecard');
      if (polymerDonorIds.has(loser.id)) inheritedAssets.push('Polymers');
      if (rawSpecDonorIds.has(loser.id)) inheritedAssets.push('Specs');
      const preservedSpecs = describePreservedSpecs(loser, mergedWinner);
      return {
        rawId: loser.id,
        rawName: loser.name,
        brand: loser.brand,
        origin: loser.sourceOrigin,
        scraper: rank,
        inheritedAssets,
        preservedSpecs,
      };
    });

    const cluster: DuplicateClusterInfo = {
      canonicalKey,
      winnerId: winner.id,
      winnerName: mergedWinner.name,
      winnerScraper: best.rank,
      variantSummary: summarizeMergedVariants(mergedWinner.mergedVariants),
      culled: culledEntries,
    };
    clusterByWinnerId.set(winner.id, cluster);
    clusters.push(cluster);
    switches.push(mergedWinner);
  }

  clusters.sort((a, b) => b.culled.length - a.culled.length || a.winnerName.localeCompare(b.winnerName));
  return { switches, rawCount: rawSwitches.length, culledCount, clusterByWinnerId, clusters, idRedirectMap };
}
