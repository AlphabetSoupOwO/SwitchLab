import type {
  BracketContender, BracketCustomConfig, BracketMatch, BracketModPolicy, BracketSeedMode,
  BracketSize, BracketState, BracketSummary, BracketUpset, ScoreCriteria,
} from '../types/bracket';
import type { SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import { clampPoolSize, planCustomBracket, wireCustomMatchGraph } from './bracketCustomPlanner';
import { getMatchParticipants, getScoringModeLabel, getSeriesTargetWins, isMatchReadyToPlay } from './bracketScoring';
import { estimateSwitchCostTier } from './costPredictor';
import { pickRandomSwitches } from './surpriseRecipes';
import { computeDerivedRatings } from './switchProfiler';
import { excludeQuarantinedSwitches } from './switchQuarantine';

export const BRACKET_STORAGE_KEY = 'switchlab-compare-bracket-v1';

export function getBracketRoundCount(size: BracketSize, state?: Pick<BracketState, 'totalRounds' | 'roundLabels'>): number {
  if (state?.totalRounds && state.totalRounds > 0) return state.totalRounds;
  if (state?.roundLabels?.length) return state.roundLabels.length;
  if (size <= 4) return 2;
  if (size <= 8) return 3;
  if (size <= 16) return 4;
  return Math.max(2, Math.ceil(Math.log2(size)));
}

export function getBracketRoundLabel(
  size: BracketSize,
  roundIndex: number,
  state?: Pick<BracketState, 'totalRounds' | 'roundLabels'>
): string {
  if (state?.roundLabels?.[roundIndex]) return state.roundLabels[roundIndex];
  const totalRounds = getBracketRoundCount(size, state);
  const fromEnd = totalRounds - 1 - roundIndex;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semifinals';
  if (fromEnd === 2) return 'Quarterfinals';
  return size === 16 ? 'Round of 16' : `Round ${roundIndex + 1}`;
}

export function getShortRoundLabel(
  size: BracketSize,
  roundIndex: number,
  state?: Pick<BracketState, 'totalRounds' | 'roundLabels'>
): string {
  const full = getBracketRoundLabel(size, roundIndex, state);
  if (full === 'Semifinals') return 'Semis';
  if (full === 'Quarterfinals') return 'QF';
  if (full === 'Round of 16') return 'R16';
  if (full.startsWith('Round ')) return `R${full.slice(6)}`;
  return full;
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

function syncLegacySlots(m: BracketMatch): BracketMatch {
  return { ...m, slotA: m.slotIds[0] ?? null, slotB: m.slotIds[1] ?? null, winnerId: m.winnerIds[0] ?? null };
}

function setMatchSlot(m: BracketMatch, slotIndex: number, entryId: string | null): BracketMatch {
  const nextSlots = [...m.slotIds];
  nextSlots[slotIndex] = entryId;
  return syncLegacySlots({ ...m, slotIds: nextSlots });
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
  lockSameProvider: boolean,
  excludeIds: string[] = []
): SwitchProfile[] {
  const excluded = new Set(excludeIds);
  const activeOnly = excludeQuarantinedSwitches(switches);
  const basePool = (seedMode === 'filter' ? getFilteredSeedPool(activeOnly, filterType, filterSound) : activeOnly)
    .filter((sw) => !excluded.has(sw.id));
  const fallbackPool = activeOnly.filter((sw) => !excluded.has(sw.id));
  const usablePool = basePool.length >= size ? basePool : fallbackPool;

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

export function findNextPendingMatchId(matches: BracketMatch[]): string | null {
  return matches.find((m) => isMatchReadyToPlay(m))?.id ?? null;
}

function autoResolveReadyByes(matches: BracketMatch[]): BracketMatch[] {
  const next = matches.map((m) => ({ ...m, slotIds: [...m.slotIds], winnerIds: [...m.winnerIds] }));
  const byId = new Map(next.map((m) => [m.id, m]));
  let changed = true;
  let guard = 0;

  while (changed && guard++ < 16) {
    changed = false;
    for (const m of next) {
      if (!m.isBye || m.winnerIds.length > 0) continue;
      const occupant = m.slotIds.find(Boolean);
      if (!occupant) continue;
      m.winnerIds = [occupant];
      m.winnerId = occupant;
      m.revealed = true;
      const route = m.nextRoutes?.[0];
      if (route) {
        const dst = byId.get(route.nextMatchId);
        if (dst && dst.slotIds[route.nextSlotIndex] !== occupant) {
          dst.slotIds[route.nextSlotIndex] = occupant;
          dst.slotA = dst.slotIds[0] ?? null;
          dst.slotB = dst.slotIds[1] ?? null;
          changed = true;
        }
      }
    }
  }
  return next.map(syncLegacySlots);
}

export function createBracketState(options: {
  size: BracketSize;
  seedMode: BracketSeedMode;
  filterType: SwitchType | 'all';
  filterSound: SoundProfile | 'all';
  blindMode: boolean;
  modPolicy: BracketModPolicy;
  switchIds: string[];
  customConfig?: BracketCustomConfig;
}): BracketState {
  const { size, seedMode, filterType, filterSound, blindMode, modPolicy, switchIds, customConfig } = options;

  // Classic exact topology for 4, 8, and 16 standard mode
  if (!customConfig && (size === 4 || size === 8 || size === 16)) {
    const trimmed = switchIds.slice(0, size);
    const contenders: BracketContender[] = trimmed.map((switchId, idx) => ({
      entryId: `c-${idx + 1}`, switchId, seed: idx + 1, modsOverride: null,
    }));
    const totalRounds = getBracketRoundCount(size);
    const matches: BracketMatch[] = [];
    for (let r = 0; r < totalRounds; r++) {
      const count = size >> (r + 1);
      for (let m = 0; m < count; m++) {
        const hasNext = r < totalRounds - 1;
        const nextMatchId = hasNext ? `r${r + 1}-m${Math.floor(m / 2)}` : null;
        const nextSlotIndex = m % 2;
        const slotA = r === 0 ? contenders[m * 2]?.entryId ?? null : null;
        const slotB = r === 0 ? contenders[m * 2 + 1]?.entryId ?? null : null;
        matches.push({
          id: `r${r}-m${m}`, roundIndex: r, matchIndex: m,
          slotIds: [slotA, slotB], slotA, slotB, advancersCount: 1,
          winnerIds: [], winnerId: null,
          nextRoutes: nextMatchId ? [{ nextMatchId, nextSlotIndex }] : [],
          nextMatchId, nextSlot: hasNext ? (nextSlotIndex === 0 ? 'a' : 'b') : null,
          revealed: !blindMode,
        });
      }
    }
    return {
      version: 1, formatMode: 'standard', size, scoringMode: 'single', totalRounds,
      seedMode, filterType, filterSound, blindMode, modPolicy,
      contenders, matches, history: [], activeMatchId: matches[0]?.id ?? null, completed: false,
    };
  }

  // Custom bracket mode: arbitrary pools, automatic byes, multi-switch pods, pinned slots, scoring
  const cfg: BracketCustomConfig = customConfig || {
    poolSize: clampPoolSize(size), defaultPodSize: 2, roundRules: {}, scoringMode: 'single', pinnedSlots: [],
  };
  const poolSize = clampPoolSize(cfg.poolSize);
  const trimmed = switchIds.slice(0, poolSize);
  const plan = planCustomBracket({ ...cfg, poolSize: trimmed.length });
  const { matches: rawMatches, preSeedSlotsByRound, byeMatchIdsByRound } = wireCustomMatchGraph(plan, blindMode);

  const contenders: BracketContender[] = trimmed.map((switchId, idx) => ({
    entryId: `c-${idx + 1}`, switchId, seed: idx + 1, modsOverride: null,
  }));
  const byId = new Map(rawMatches.map((m) => [m.id, m]));
  const placedEntryIds = new Set<string>();
  const entryBySwitch = new Map<string, BracketContender>();
  for (const c of contenders) {
    if (!entryBySwitch.has(c.switchId)) entryBySwitch.set(c.switchId, c);
  }

  // 1. Place pre-seeded pinned contenders directly into later rounds
  const usedPreSeedByRound = new Map<number, number>();
  for (const pin of cfg.pinnedSlots) {
    if (pin.mode !== 'round-seed') continue;
    const entry = entryBySwitch.get(pin.switchId);
    if (!entry || placedEntryIds.has(entry.entryId)) continue;
    const r = Math.min(plan.rounds.length - 1, Math.max(1, pin.targetRound ?? 1));
    const slots = preSeedSlotsByRound.get(r) || [];
    const used = usedPreSeedByRound.get(r) || 0;
    const dstInfo = slots[used];
    if (!dstInfo) continue;
    const dst = byId.get(dstInfo.matchId);
    if (!dst) continue;
    dst.slotIds[dstInfo.slotIndex] = entry.entryId;
    dst.isPreSeeded = true;
    usedPreSeedByRound.set(r, used + 1);
    placedEntryIds.add(entry.entryId);
    entry.pinMode = 'round-seed';
  }

  // 2. Place auto-bye pinned contenders directly into Round 0 bye slots
  const r0Byes = (byeMatchIdsByRound.get(0) || []).map((id) => byId.get(id)).filter((m): m is BracketMatch => Boolean(m));
  let byeCursor = 0;
  for (const pin of cfg.pinnedSlots) {
    if (pin.mode !== 'auto-bye') continue;
    const entry = entryBySwitch.get(pin.switchId);
    if (!entry || placedEntryIds.has(entry.entryId)) continue;
    const byeMatch = r0Byes[byeCursor++];
    if (!byeMatch) continue;
    byeMatch.slotIds[0] = entry.entryId;
    placedEntryIds.add(entry.entryId);
    entry.pinMode = 'auto-bye';
  }

  // 3. Place fixed Round-1 slot pins
  const r0Matches = rawMatches.filter((m) => m.roundIndex === 0 && !m.isBye);
  const r0FlatSlots: Array<{ match: BracketMatch; slotIndex: number }> = [];
  for (const m of r0Matches) {
    for (let s = 0; s < m.slotIds.length; s++) r0FlatSlots.push({ match: m, slotIndex: s });
  }
  for (const pin of cfg.pinnedSlots) {
    if (pin.mode !== 'round1') continue;
    const entry = entryBySwitch.get(pin.switchId);
    if (!entry || placedEntryIds.has(entry.entryId)) continue;
    const targetIdx = typeof pin.slotIndex === 'number' ? pin.slotIndex : 0;
    const dst = r0FlatSlots[Math.max(0, Math.min(r0FlatSlots.length - 1, targetIdx))];
    if (!dst || dst.match.slotIds[dst.slotIndex]) continue;
    dst.match.slotIds[dst.slotIndex] = entry.entryId;
    placedEntryIds.add(entry.entryId);
    entry.pinMode = 'round1';
  }

  // 4. Fill remaining Round-0 bye slots first (top seeds get auto-byes), then remaining R0 match slots
  const unplaced = contenders.filter((c) => !placedEntryIds.has(c.entryId));
  let uIdx = 0;
  for (const byeMatch of r0Byes) {
    if (!byeMatch.slotIds[0] && uIdx < unplaced.length) {
      byeMatch.slotIds[0] = unplaced[uIdx++].entryId;
    }
  }
  for (const slot of r0FlatSlots) {
    if (!slot.match.slotIds[slot.slotIndex] && uIdx < unplaced.length) {
      slot.match.slotIds[slot.slotIndex] = unplaced[uIdx++].entryId;
    }
  }

  const resolvedMatches = autoResolveReadyByes(rawMatches);
  const nextActiveId = findNextPendingMatchId(resolvedMatches);

  return {
    version: 1, formatMode: 'custom', size: trimmed.length, scoringMode: cfg.scoringMode,
    totalRounds: plan.rounds.length, roundLabels: plan.rounds.map((r) => r.label),
    seedMode, filterType, filterSound, blindMode, modPolicy,
    contenders, matches: resolvedMatches, history: [],
    activeMatchId: nextActiveId, completed: nextActiveId === null && resolvedMatches.every((m) => Boolean(m.winnerId || m.isBye)),
  };
}

function finalizeMatchWinners(
  state: BracketState,
  matchId: string,
  winnerIds: string[],
  extra?: { scores?: Record<string, ScoreCriteria>; prevSeriesWins?: Record<string, number>; prevSeriesRound?: number; prevScores?: Record<string, ScoreCriteria> }
): BracketState {
  const target = state.matches.find((m) => m.id === matchId);
  if (!target || target.winnerIds.length > 0 || target.isBye) return state;
  const participants = getMatchParticipants(target);
  const validWinners = winnerIds.filter((id, idx, arr) => participants.includes(id) && arr.indexOf(id) === idx).slice(0, target.advancersCount);
  if (validWinners.length !== Math.min(target.advancersCount, participants.length - 1)) return state;

  const loserIds = participants.filter((id) => !validWinners.includes(id));
  const routes = target.nextRoutes && target.nextRoutes.length > 0
    ? target.nextRoutes
    : target.nextMatchId ? [{ nextMatchId: target.nextMatchId, nextSlotIndex: target.nextSlot === 'b' ? 1 : 0 }] : [];

  let nextMatches = state.matches.map((m) => {
    if (m.id === matchId) {
      return syncLegacySlots({
        ...m, winnerIds: validWinners, revealed: true,
        scores: extra?.scores ?? m.scores,
      });
    }
    return m;
  });

  validWinners.forEach((wId, idx) => {
    const route = routes[idx];
    if (!route) return;
    nextMatches = nextMatches.map((m) => (m.id === route.nextMatchId ? setMatchSlot(m, route.nextSlotIndex, wId) : m));
  });

  nextMatches = autoResolveReadyByes(nextMatches);
  const nextActiveId = findNextPendingMatchId(nextMatches);
  const allNonByeDone = nextMatches.every((m) => m.isBye || m.winnerIds.length > 0);

  return {
    ...state,
    matches: nextMatches,
    history: [
      ...state.history,
      {
        kind: 'match', matchId, roundIndex: target.roundIndex,
        winnerId: validWinners[0], winnerIds: validWinners,
        loserId: loserIds[0] || '', loserIds,
        blindAtPick: state.blindMode && !target.revealed,
        prevSeriesWins: extra?.prevSeriesWins, prevSeriesRound: extra?.prevSeriesRound, prevScores: extra?.prevScores,
      },
    ],
    activeMatchId: nextActiveId,
    completed: nextActiveId === null && allNonByeDone,
  };
}

export function advanceBracketWinner(state: BracketState, matchId: string, winnerId: string): BracketState {
  return finalizeMatchWinners(state, matchId, [winnerId]);
}

export function advanceBracketWinners(state: BracketState, matchId: string, winnerIds: string[]): BracketState {
  return finalizeMatchWinners(state, matchId, winnerIds);
}

export function submitMatchPoints(state: BracketState, matchId: string, scores: Record<string, ScoreCriteria>, winnerIds: string[]): BracketState {
  const target = state.matches.find((m) => m.id === matchId);
  if (!target) return state;
  return finalizeMatchWinners(state, matchId, winnerIds, { scores, prevScores: target.scores });
}

export function recordSeriesWin(state: BracketState, matchId: string, entryId: string): BracketState {
  const target = state.matches.find((m) => m.id === matchId);
  if (!target || target.winnerIds.length > 0 || target.isBye) return state;
  const participants = getMatchParticipants(target);
  if (!participants.includes(entryId)) return state;

  const targetWins = getSeriesTargetWins(state.scoringMode);
  const prevWins = { ...(target.seriesWins || {}) };
  const prevRound = target.seriesRound || 1;
  const nextWins = { ...prevWins, [entryId]: (prevWins[entryId] || 0) + 1 };
  const clinched = participants.filter((id) => (nextWins[id] || 0) >= targetWins);

  if (clinched.length >= target.advancersCount) {
    const withUpdatedSeries = {
      ...state,
      matches: state.matches.map((m) => (m.id === matchId ? { ...m, seriesWins: nextWins, seriesRound: prevRound + 1 } : m)),
    };
    return finalizeMatchWinners(withUpdatedSeries, matchId, clinched.slice(0, target.advancersCount), {
      prevSeriesWins: prevWins, prevSeriesRound: prevRound,
    });
  }

  return {
    ...state,
    matches: state.matches.map((m) => (m.id === matchId ? { ...m, seriesWins: nextWins, seriesRound: prevRound + 1 } : m)),
    history: [
      ...state.history,
      {
        kind: 'series-game', matchId, roundIndex: target.roundIndex,
        winnerId: entryId, loserId: '', blindAtPick: state.blindMode && !target.revealed,
        prevSeriesWins: prevWins, prevSeriesRound: prevRound,
      },
    ],
  };
}

export function undoLastBracketPick(state: BracketState): BracketState {
  if (state.history.length === 0) return state;
  const last = state.history[state.history.length - 1];
  const target = state.matches.find((m) => m.id === last.matchId);
  if (!target) return state;

  if (last.kind === 'series-game') {
    return {
      ...state,
      matches: state.matches.map((m) =>
        m.id === last.matchId ? { ...m, seriesWins: last.prevSeriesWins || {}, seriesRound: last.prevSeriesRound || 1 } : m
      ),
      history: state.history.slice(0, -1),
      activeMatchId: last.matchId,
      completed: false,
    };
  }

  const routes = target.nextRoutes && target.nextRoutes.length > 0
    ? target.nextRoutes
    : target.nextMatchId ? [{ nextMatchId: target.nextMatchId, nextSlotIndex: target.nextSlot === 'b' ? 1 : 0 }] : [];
  const routeMap = new Map(routes.map((r) => [`${r.nextMatchId}:${r.nextSlotIndex}`, true]));

  const nextMatches = state.matches.map((m) => {
    if (m.id === last.matchId) {
      return syncLegacySlots({
        ...m, winnerIds: [], revealed: last.blindAtPick ? false : m.revealed,
        seriesWins: last.prevSeriesWins ?? m.seriesWins,
        seriesRound: last.prevSeriesRound ?? m.seriesRound,
        scores: last.prevScores ?? m.scores,
      });
    }
    let updated = m;
    for (let s = 0; s < m.slotIds.length; s++) {
      if (routeMap.has(`${m.id}:${s}`)) {
        updated = setMatchSlot(updated, s, null);
        updated = syncLegacySlots({ ...updated, winnerIds: [] });
      }
    }
    return updated;
  });

  return {
    ...state, matches: nextMatches, history: state.history.slice(0, -1), activeMatchId: last.matchId, completed: false,
  };
}

export function computeBracketSummary(state: BracketState, switchMap: Map<string, SwitchProfile>): BracketSummary | null {
  if (!state.completed) return null;
  const nonByes = state.matches.filter((m) => !m.isBye);
  const finalMatch = nonByes[nonByes.length - 1];
  if (!finalMatch?.winnerId) return null;
  const finalParticipants = getMatchParticipants(finalMatch);
  const runnerUpId = finalParticipants.find((id) => id !== finalMatch.winnerId) || '';
  const contenderMap = new Map(state.contenders.map((c) => [c.entryId, c]));

  const upsets: BracketUpset[] = [];
  for (const m of nonByes) {
    const winners = m.winnerIds?.length ? m.winnerIds : m.winnerId ? [m.winnerId] : [];
    const losers = getMatchParticipants(m).filter((id) => !winners.includes(id));
    if (winners.length === 0 || losers.length === 0) continue;
    for (const wId of winners) {
      for (const lId of losers) {
        const wSw = switchMap.get(contenderMap.get(wId)?.switchId || '');
        const lSw = switchMap.get(contenderMap.get(lId)?.switchId || '');
        const wRating = getRating(wSw);
        const lRating = getRating(lSw);
        const wTier = getTier(wSw);
        const lTier = getTier(lSw);
        const ratingUpset = lRating - wRating >= 3;
        const tierUpset = lTier.num - wTier.num >= 2;
        if (ratingUpset || tierUpset) {
          upsets.push({
            matchId: `${m.id}-${wId}-${lId}`,
            roundLabel: getBracketRoundLabel(state.size, m.roundIndex, state),
            winnerId: wId, loserId: lId,
            winnerRating: wRating, loserRating: lRating,
            winnerTier: wTier.sym, loserTier: lTier.sym,
            reason: ratingUpset && tierUpset ? 'both' : ratingUpset ? 'rating' : 'tier',
          });
        }
      }
    }
  }

  return {
    winnerId: finalMatch.winnerId,
    runnerUpId,
    totalMatches: nonByes.length,
    totalByes: state.matches.filter((m) => m.isBye).length,
    upsets,
  };
}

export function formatBracketExportText(
  state: BracketState,
  summary: BracketSummary,
  switchMap: Map<string, SwitchProfile>,
  sourceMode?: 'common-scraped' | 'dsp-fallback' | 'mixed',
  sourceProviderName?: string
): string {
  const cMap = new Map(state.contenders.map((c) => [c.entryId, c]));
  const nameOf = (entryId: string) => switchMap.get(cMap.get(entryId)?.switchId || '')?.name || entryId;
  const sourceLabel = sourceMode === 'mixed'
    ? 'Mixed Rigs (non-lab; mic/case setups differ)'
    : sourceMode === 'common-scraped'
      ? `Matched Single-Rig (${sourceProviderName || 'Scraped'}, non-lab)`
      : 'SwitchLab Physical DSP Fallback (Simulated)';
  const lines = [
    `SwitchLab Shootout Bracket (${state.size} Contenders${state.formatMode === 'custom' ? ' · Custom' : ''})`,
    `Winner: ${nameOf(summary.winnerId)}`,
    `Runner-Up: ${nameOf(summary.runnerUpId)}`,
    `Scoring: ${getScoringModeLabel(state.scoringMode)} | Blind Mode: ${state.blindMode ? 'On' : 'Off'} | Mods: ${state.modPolicy === 'locked' ? 'Locked Rack (Sim)' : 'Per-Contender (Sim)'}`,
    `Audio Source: ${sourceLabel}`,
    'Note: Ratings, dBA loudness, cost tiers, and active mod states are modeled SwitchLab estimates/simulations — not per-unit lab measurements.',
    '',
    'Results:',
  ];
  for (const m of state.matches) {
    if (m.isBye) {
      if (m.slotIds[0]) lines.push(`- [${getBracketRoundLabel(state.size, m.roundIndex, state)}] ${nameOf(m.slotIds[0])} (BYE)`);
      continue;
    }
    const winners = m.winnerIds?.length ? m.winnerIds : m.winnerId ? [m.winnerId] : [];
    if (winners.length === 0) continue;
    const vs = getMatchParticipants(m).map(nameOf).join(' vs ');
    lines.push(`- [${getBracketRoundLabel(state.size, m.roundIndex, state)}] ${vs} -> ${winners.map(nameOf).join(', ')}`);
  }
  if (summary.upsets.length > 0) {
    lines.push('', 'Notable Upsets (est. ratings / tiers):');
    for (const u of summary.upsets) {
      lines.push(`- [${u.roundLabel}] ${nameOf(u.winnerId)} (${u.winnerRating}, ${u.winnerTier}) beat ${nameOf(u.loserId)} (${u.loserRating}, ${u.loserTier})`);
    }
  }
  return lines.join('\n');
}

function hydrateSavedBracket(raw: BracketState): BracketState {
  const matches = raw.matches.map((m) => {
    const slotIds = Array.isArray(m.slotIds) && m.slotIds.length > 0 ? m.slotIds : [m.slotA ?? null, m.slotB ?? null];
    const winnerIds = Array.isArray(m.winnerIds) ? m.winnerIds : m.winnerId ? [m.winnerId] : [];
    return { ...m, slotIds, advancersCount: m.advancersCount || 1, winnerIds };
  });
  return { ...raw, formatMode: raw.formatMode || 'standard', scoringMode: raw.scoringMode || 'single', matches };
}

export function loadSavedBracket(): BracketState | null {
  try {
    const raw = window.localStorage.getItem(BRACKET_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BracketState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.contenders) || !Array.isArray(parsed.matches)) return null;
    return hydrateSavedBracket(parsed);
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
