import type { SwitchProfile } from '../types/switch';
import { tokenizeForSimilarity } from './switchDuplicateKey';
import { scoreSwitchCandidate } from './switchScraperRank';

export interface NearDuplicateCandidate {
  a: SwitchProfile;
  b: SwitchProfile;
  similarityPct: number;
  differenceSummary: string;
  aScraper: string;
  bScraper: string;
}

function describeDifference(a: SwitchProfile, b: SwitchProfile): string {
  const diffs: string[] = [];
  if (a.type !== b.type) diffs.push(`Type (${a.type} vs ${b.type})`);
  if (Math.abs(a.bottomOutForce - b.bottomOutForce) >= 3) diffs.push(`Weight (${a.bottomOutForce}g vs ${b.bottomOutForce}g)`);
  if (a.mountPins !== b.mountPins) diffs.push(`Pins (${a.mountPins} vs ${b.mountPins})`);
  if (a.stemMaterial !== b.stemMaterial) diffs.push(`Stem (${a.stemMaterial} vs ${b.stemMaterial})`);
  if (diffs.length === 0) return 'Close variant / naming revision';
  return diffs.slice(0, 2).join(' · ');
}

function jaccardSimilarity(tokensA: string[], tokensB: string[]): number {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let shared = 0;
  for (const t of setA) if (setB.has(t)) shared++;
  const union = setA.size + setB.size - shared;
  return union > 0 ? shared / union : 0;
}

export function findNearDuplicatesForSwitch(
  target: SwitchProfile,
  switches: SwitchProfile[],
  limit = 6
): NearDuplicateCandidate[] {
  const tTokens = tokenizeForSimilarity(target.name);
  if (tTokens.length === 0) return [];
  const tScraper = scoreSwitchCandidate(target).label;
  const results: NearDuplicateCandidate[] = [];

  for (const other of switches) {
    if (other.id === target.id) continue;
    const oTokens = tokenizeForSimilarity(other.name);
    const sim = jaccardSimilarity(tTokens, oTokens);
    if (sim < 0.62) continue;
    results.push({
      a: target,
      b: other,
      similarityPct: Math.round(sim * 100),
      differenceSummary: describeDifference(target, other),
      aScraper: tScraper,
      bScraper: scoreSwitchCandidate(other).label,
    });
  }
  return results.sort((x, y) => y.similarityPct - x.similarityPct).slice(0, limit);
}

export function findNearDuplicatePairs(switches: SwitchProfile[], limit = 60): NearDuplicateCandidate[] {
  const tokenIndex = new Map<string, number[]>();
  const tokenized = switches.map((sw, idx) => {
    const tokens = Array.from(new Set(tokenizeForSimilarity(sw.name)));
    for (const tok of tokens) {
      if (tok.length < 2) continue;
      const arr = tokenIndex.get(tok);
      if (arr) arr.push(idx);
      else tokenIndex.set(tok, [idx]);
    }
    return tokens;
  });

  const seenPairs = new Set<string>();
  const pairs: NearDuplicateCandidate[] = [];

  for (let i = 0; i < switches.length; i++) {
    const tA = tokenized[i];
    if (tA.length < 2) continue;
    const candidateCounts = new Map<number, number>();
    for (const tok of tA) {
      const bucket = tokenIndex.get(tok);
      if (!bucket || bucket.length > 220) continue;
      for (const j of bucket) {
        if (j <= i) continue;
        candidateCounts.set(j, (candidateCounts.get(j) || 0) + 1);
      }
    }
    for (const [j, shared] of candidateCounts.entries()) {
      if (shared < 2) continue;
      const tB = tokenized[j];
      const union = new Set([...tA, ...tB]).size;
      const sim = union > 0 ? shared / union : 0;
      if (sim < 0.72) continue;
      const key = `${i}|${j}`;
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      pairs.push({
        a: switches[i],
        b: switches[j],
        similarityPct: Math.round(sim * 100),
        differenceSummary: describeDifference(switches[i], switches[j]),
        aScraper: scoreSwitchCandidate(switches[i]).label,
        bScraper: scoreSwitchCandidate(switches[j]).label,
      });
    }
  }

  return pairs.sort((x, y) => y.similarityPct - x.similarityPct).slice(0, limit);
}
