import type {
  BracketContender, BracketMatch, BracketModPolicy, BracketSeedMode, BracketSize, BracketState, BracketSummary, BracketUpset,
} from '../types/bracket';
import type { SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import { estimateSwitchCostTier } from './costPredictor';
import { pickRandomSwitches } from './surpriseRecipes';
import { computeDerivedRatings } from './switchProfiler';

export const BRACKET_STORAGE_KEY = 'switchlab-compare-bracket-v1';

export function getBracketRoundCount(size: BracketSize): number {
  return size === 16 ? 4 : size === 8 ? 3 : 2;
}

export function getBracketRoundLabel(size: BracketSize, roundIndex: number): string {
  const totalRounds = getBracketRoundCount(size);
  const fromEnd = totalRounds - 1 - roundIndex;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semifinals';
  if (fromEnd === 2) return 'Quarterfinals';
  return 'Round of 16';
}

export function getShortRoundLabel(size: BracketSize, roundIndex: number): string {
  const totalRounds = getBracketRoundCount(size);
  const fromEnd = totalRounds - 1 - roundIndex;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semis';
  if (fromEnd === 2) return 'QF';
  return 'R16';
}

function getRating(sw?: SwitchProfile): number {
  if (!sw) return 0;
  return (sw.ratings?.overall !== undefined ? sw.ratings : computeDerivedRatings(sw)).overall;
}

function getTier(sw?: SwitchProfile): { num: number; sym: string } {
  if (!sw) return { num: 0, sym: '?' };
  const t = estimateSwitchCostTier(sw);
  return { num: t.tier, sym: t.symbols };
}

export function getFilteredSeedPool(
  switches: SwitchProfile[],
  filterType: SwitchType | 'all',
  filterSound: SoundProfile | 'all'
): SwitchProfile[] {
  return switches.filter((sw) => {
    if (filterType !== 'all' && sw.type !== filterType) return false;
    if (filterSound !== 'all' && sw.soundProfile !== filterSound) return false;
    return true;
  });
}

export function selectBracketSwitches(
  switches: SwitchProfile[],
  size: BracketSize,
  seedMode: BracketSeedMode,
  filterType: SwitchType | 'all',
  filterSound: SoundProfile | 'all',
  lockSameProvider: boolean
): SwitchProfile[] {
  const basePool = seedMode === 'filter' ? getFilteredSeedPool(switches, filterType, filterSound) : switches;
  const usablePool = basePool.length >= size ? basePool : switches;

  if (lockSameProvider && usablePool.length >= size) {
    const buckets = new Map<string, SwitchProfile[]>();
    for (const sw of usablePool) {
      for (const p of sw.providers) {
        if (!p.providerId || p.providerId === 'switchlab-dsp') continue;
        const arr = buckets.get(p.providerId);
        if (arr) arr.push(sw);
        else buckets.set(p.providerId, [sw]);
      }
    }
    const viable = Array.from(buckets.values())
      .filter((arr) => arr.length >= size)
      .sort((a, b) => b.length - a.length);
    if (viable[0]) return pickRandomSwitches(viable[0], size);
  }

  return pickRandomSwitches(usablePool, size);
}

export function createBracketState(options: {
  size: BracketSize;
  seedMode: BracketSeedMode;
  filterType: SwitchType | 'all';
  filterSound: SoundProfile | 'all';
  blindMode: boolean;
  modPolicy: BracketModPolicy;
  switchIds: string[];
}): BracketState {
  const { size, seedMode, filterType, filterSound, blindMode, modPolicy, switchIds } = options;
  const trimmed = switchIds.slice(0, size);
  const contenders: BracketContender[] = trimmed.map((switchId, idx) => ({
    entryId: `c-${idx + 1}`,
    switchId,
    seed: idx + 1,
    modsOverride: null,
  }));

  const totalRounds = getBracketRoundCount(size);
  const matches: BracketMatch[] = [];

  for (let r = 0; r < totalRounds; r++) {
    const count = size >> (r + 1);
    for (let m = 0; m < count; m++) {
      const id = `r${r}-m${m}`;
      const hasNext = r < totalRounds - 1;
      matches.push({
        id,
        roundIndex: r,
        matchIndex: m,
        slotA: r === 0 ? contenders[m * 2]?.entryId ?? null : null,
        slotB: r === 0 ? contenders[m * 2 + 1]?.entryId ?? null : null,
        winnerId: null,
        nextMatchId: hasNext ? `r${r + 1}-m${Math.floor(m / 2)}` : null,
        nextSlot: hasNext ? (m % 2 === 0 ? 'a' : 'b') : null,
        revealed: !blindMode,
      });
    }
  }

  return {
    version: 1,
    size,
    seedMode,
    filterType,
    filterSound,
    blindMode,
    modPolicy,
    contenders,
    matches,
    history: [],
    activeMatchId: matches[0]?.id ?? null,
    completed: false,
  };
}

export function findNextPendingMatchId(matches: BracketMatch[]): string | null {
  const ready = matches.find((m) => !m.winnerId && m.slotA && m.slotB);
  return ready?.id ?? null;
}

export function advanceBracketWinner(state: BracketState, matchId: string, winnerId: string): BracketState {
  const target = state.matches.find((m) => m.id === matchId);
  if (!target || target.winnerId || !target.slotA || !target.slotB) return state;
  if (winnerId !== target.slotA && winnerId !== target.slotB) return state;

  const loserId = winnerId === target.slotA ? target.slotB : target.slotA;
  const nextMatches = state.matches.map((m) => {
    if (m.id === matchId) return { ...m, winnerId, revealed: true };
    if (target.nextMatchId && m.id === target.nextMatchId) {
      return target.nextSlot === 'a' ? { ...m, slotA: winnerId } : { ...m, slotB: winnerId };
    }
    return m;
  });

  const nextActiveId = findNextPendingMatchId(nextMatches);
  return {
    ...state,
    matches: nextMatches,
    history: [
      ...state.history,
      { matchId, roundIndex: target.roundIndex, winnerId, loserId, blindAtPick: state.blindMode && !target.revealed },
    ],
    activeMatchId: nextActiveId,
    completed: nextActiveId === null && nextMatches.every((m) => Boolean(m.winnerId)),
  };
}

export function undoLastBracketPick(state: BracketState): BracketState {
  if (state.history.length === 0) return state;
  const last = state.history[state.history.length - 1];
  const target = state.matches.find((m) => m.id === last.matchId);
  if (!target) return state;

  const nextMatches = state.matches.map((m) => {
    if (m.id === last.matchId) {
      return { ...m, winnerId: null, revealed: last.blindAtPick ? false : m.revealed };
    }
    if (target.nextMatchId && m.id === target.nextMatchId) {
      return target.nextSlot === 'a' ? { ...m, slotA: null, winnerId: null } : { ...m, slotB: null, winnerId: null };
    }
    return m;
  });

  return {
    ...state,
    matches: nextMatches,
    history: state.history.slice(0, -1),
    activeMatchId: last.matchId,
    completed: false,
  };
}

export function computeBracketSummary(state: BracketState, switchMap: Map<string, SwitchProfile>): BracketSummary | null {
  if (!state.completed) return null;
  const finalMatch = state.matches[state.matches.length - 1];
  if (!finalMatch?.winnerId || !finalMatch.slotA || !finalMatch.slotB) return null;
  const runnerUpId = finalMatch.winnerId === finalMatch.slotA ? finalMatch.slotB : finalMatch.slotA;
  const contenderMap = new Map(state.contenders.map((c) => [c.entryId, c]));

  const upsets: BracketUpset[] = [];
  for (const m of state.matches) {
    if (!m.winnerId || !m.slotA || !m.slotB) continue;
    const loserId = m.winnerId === m.slotA ? m.slotB : m.slotA;
    const wSw = switchMap.get(contenderMap.get(m.winnerId)?.switchId || '');
    const lSw = switchMap.get(contenderMap.get(loserId)?.switchId || '');
    const wRating = getRating(wSw);
    const lRating = getRating(lSw);
    const wTier = getTier(wSw);
    const lTier = getTier(lSw);
    const ratingUpset = lRating - wRating >= 3;
    const tierUpset = lTier.num - wTier.num >= 2;
    if (ratingUpset || tierUpset) {
      upsets.push({
        matchId: m.id,
        roundLabel: getBracketRoundLabel(state.size, m.roundIndex),
        winnerId: m.winnerId,
        loserId,
        winnerRating: wRating,
        loserRating: lRating,
        winnerTier: wTier.sym,
        loserTier: lTier.sym,
        reason: ratingUpset && tierUpset ? 'both' : ratingUpset ? 'rating' : 'tier',
      });
    }
  }

  return { winnerId: finalMatch.winnerId, runnerUpId, totalMatches: state.matches.length, upsets };
}

export function formatBracketExportText(
  state: BracketState,
  summary: BracketSummary,
  switchMap: Map<string, SwitchProfile>
): string {
  const cMap = new Map(state.contenders.map((c) => [c.entryId, c]));
  const nameOf = (entryId: string) => switchMap.get(cMap.get(entryId)?.switchId || '')?.name || entryId;
  const lines = [
    `SwitchLab Shootout Bracket (${state.size} Contenders)`,
    `Winner: ${nameOf(summary.winnerId)}`,
    `Runner-Up: ${nameOf(summary.runnerUpId)}`,
    `Blind Mode: ${state.blindMode ? 'On' : 'Off'} | Mods: ${state.modPolicy === 'locked' ? 'Locked Rack' : 'Per-Contender'}`,
    '',
    'Results:',
  ];
  for (const m of state.matches) {
    if (!m.slotA || !m.slotB || !m.winnerId) continue;
    const label = getBracketRoundLabel(state.size, m.roundIndex);
    lines.push(`- [${label}] ${nameOf(m.slotA)} vs ${nameOf(m.slotB)} -> ${nameOf(m.winnerId)}`);
  }
  if (summary.upsets.length > 0) {
    lines.push('', 'Notable Upsets:');
    for (const u of summary.upsets) {
      lines.push(`- [${u.roundLabel}] ${nameOf(u.winnerId)} (${u.winnerRating}, ${u.winnerTier}) beat ${nameOf(u.loserId)} (${u.loserRating}, ${u.loserTier})`);
    }
  }
  return lines.join('\n');
}

export function loadSavedBracket(): BracketState | null {
  try {
    const raw = window.localStorage.getItem(BRACKET_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BracketState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.contenders) || !Array.isArray(parsed.matches)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveBracketState(state: BracketState | null): void {
  try {
    if (!state) window.localStorage.removeItem(BRACKET_STORAGE_KEY);
    else window.localStorage.setItem(BRACKET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy errors
  }
}
