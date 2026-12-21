import type { BracketMatch, BracketScoringMode, ScoreCriteria } from '../types/bracket';

export const DEFAULT_SCORE_CRITERIA: ScoreCriteria = { sound: 5, feel: 5, return: 5 };

export function getScoringModeLabel(mode?: BracketScoringMode): string {
  if (mode === 'points') return 'Points (Sound / Feel / Return)';
  if (mode === 'bo3') return 'Best of 3';
  if (mode === 'bo5') return 'Best of 5';
  return 'Single Pick';
}

export function getSeriesTargetWins(mode?: BracketScoringMode): number {
  if (mode === 'bo3') return 2;
  if (mode === 'bo5') return 3;
  return 1;
}

export function getCriteriaTotal(criteria?: ScoreCriteria): number {
  if (!criteria) return 15;
  return Math.max(0, Math.min(10, criteria.sound))
    + Math.max(0, Math.min(10, criteria.feel))
    + Math.max(0, Math.min(10, criteria.return));
}

export function clampCriteria(next: ScoreCriteria): ScoreCriteria {
  const c = (v: number) => Math.max(0, Math.min(10, Math.round(v)));
  return { sound: c(next.sound), feel: c(next.feel), return: c(next.return) };
}

export interface PointsRankingResult {
  ranked: Array<{ entryId: string; total: number }>;
  autoWinners: string[];
  hasTieAtCutoff: boolean;
  tiedEntryIds: string[];
}

export function evaluatePointsMatch(
  match: BracketMatch,
  scores: Record<string, ScoreCriteria>
): PointsRankingResult {
  const activeIds = match.slotIds.filter((id): id is string => Boolean(id));
  const ranked = activeIds
    .map((entryId) => ({ entryId, total: getCriteriaTotal(scores[entryId] || DEFAULT_SCORE_CRITERIA) }))
    .sort((a, b) => b.total - a.total);

  const k = Math.min(match.advancersCount, Math.max(1, ranked.length - 1));
  if (ranked.length <= k) {
    return { ranked, autoWinners: ranked.map((r) => r.entryId), hasTieAtCutoff: false, tiedEntryIds: [] };
  }

  const cutoffScore = ranked[k - 1].total;
  const nextScore = ranked[k].total;
  if (cutoffScore === nextScore) {
    const tiedEntryIds = ranked.filter((r) => r.total === cutoffScore).map((r) => r.entryId);
    const autoWinners = ranked.filter((r) => r.total > cutoffScore).map((r) => r.entryId);
    return { ranked, autoWinners, hasTieAtCutoff: true, tiedEntryIds };
  }

  return {
    ranked,
    autoWinners: ranked.slice(0, k).map((r) => r.entryId),
    hasTieAtCutoff: false,
    tiedEntryIds: [],
  };
}

export function getMatchParticipants(match: BracketMatch): string[] {
  if (Array.isArray(match.slotIds) && match.slotIds.length > 0) {
    return match.slotIds.filter((id): id is string => Boolean(id));
  }
  const list: string[] = [];
  if (match.slotA) list.push(match.slotA);
  if (match.slotB) list.push(match.slotB);
  return list;
}

export function isMatchReadyToPlay(match: BracketMatch): boolean {
  if (match.isBye || match.winnerId) return false;
  const totalSlots = Array.isArray(match.slotIds) ? match.slotIds.length : 2;
  const filled = getMatchParticipants(match).length;
  return filled >= 2 && filled === totalSlots;
}
