import type { BracketState, BracketSummary, BracketWinnerRecord } from '../types/bracket';
import type { SwitchProfile } from '../types/switch';

export const BRACKET_WINNERS_STORAGE_KEY = 'switchlab-bracket-winners-v1';
export const REPO_WINNERS_FILTER_STORAGE_KEY = 'switchlab-repo-winners-filter-v1';

export type BracketWinnerInput = Omit<BracketWinnerRecord, 'wonAt' | 'wins'>;

export function extractBracketWinnerInput(
  state: BracketState,
  summary: BracketSummary,
  switchMap: Map<string, SwitchProfile>
): BracketWinnerInput | null {
  const winnerEntry = state.contenders.find((c) => c.entryId === summary.winnerId);
  if (!winnerEntry) return null;
  const winnerSw = switchMap.get(winnerEntry.switchId);
  if (!winnerSw) return null;

  const runnerEntry = state.contenders.find((c) => c.entryId === summary.runnerUpId);
  const runnerSw = runnerEntry ? switchMap.get(runnerEntry.switchId) : undefined;

  return {
    switchId: winnerSw.id,
    name: winnerSw.name,
    brand: winnerSw.brand,
    size: state.size,
    blindMode: state.blindMode,
    runnerUpName: runnerSw?.name,
  };
}

export function recordBracketWinner(
  existing: BracketWinnerRecord[],
  incoming: BracketWinnerInput,
  wonAt = new Date().toISOString()
): BracketWinnerRecord[] {
  const match = existing.find((r) => r.switchId === incoming.switchId);
  const updated: BracketWinnerRecord = {
    ...incoming,
    wonAt,
    wins: match ? match.wins + 1 : 1,
  };
  return [updated, ...existing.filter((r) => r.switchId !== incoming.switchId)];
}

export function unrecordBracketWinner(
  existing: BracketWinnerRecord[],
  switchId: string
): BracketWinnerRecord[] {
  const match = existing.find((r) => r.switchId === switchId);
  if (!match) return existing;
  if (match.wins <= 1) return existing.filter((r) => r.switchId !== switchId);
  return existing.map((r) => (r.switchId === switchId ? { ...r, wins: r.wins - 1 } : r));
}

export function removeBracketWinner(
  existing: BracketWinnerRecord[],
  switchId: string
): BracketWinnerRecord[] {
  if (!existing.some((r) => r.switchId === switchId)) return existing;
  return existing.filter((r) => r.switchId !== switchId);
}

export function buildBracketWinnerWinMap(records: BracketWinnerRecord[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of records) {
    if (r.switchId && r.wins > 0) map.set(r.switchId, r.wins);
  }
  return map;
}

export function loadBracketWinners(): BracketWinnerRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BRACKET_WINNERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is BracketWinnerRecord =>
        Boolean(r && typeof r.switchId === 'string' && typeof r.name === 'string' && typeof r.wins === 'number' && r.wins > 0)
    );
  } catch {
    return [];
  }
}

export function saveBracketWinners(records: BracketWinnerRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BRACKET_WINNERS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function loadRepoWinnersFilter(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get('winners');
    if (param === '1' || param === 'true') return true;
    if (param === '0' || param === 'false') return false;
    return window.localStorage.getItem(REPO_WINNERS_FILTER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveRepoWinnersFilter(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) window.localStorage.setItem(REPO_WINNERS_FILTER_STORAGE_KEY, '1');
    else window.localStorage.removeItem(REPO_WINNERS_FILTER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function syncRepoWinnersQueryParam(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase() !== 'repository') return;
  const url = new URL(window.location.href);
  const current = url.searchParams.get('winners') === '1';
  if (current === enabled) return;
  if (enabled) url.searchParams.set('winners', '1');
  else url.searchParams.delete('winners');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}
