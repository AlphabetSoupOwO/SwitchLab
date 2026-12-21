import type {
  BracketAdvancers,
  BracketCustomConfig,
  BracketMatch,
  BracketMatchRoute,
  BracketPodSize,
  BracketRoundRule,
} from '../types/bracket';

export const CUSTOM_MIN_POOL = 3;
export const CUSTOM_MAX_POOL = 32;

export interface PlannedRound {
  roundIndex: number;
  label: string;
  shortLabel: string;
  entrantsCount: number;
  preSeededCount: number;
  matchSizes: number[];
  podSize: BracketPodSize;
  advancersPerPod: BracketAdvancers;
  byeCount: number;
  outgoingSlots: number;
}

export interface CustomBracketPlan {
  poolSize: number;
  rounds: PlannedRound[];
  totalMatches: number;
  totalByes: number;
}

export function clampPoolSize(n: number): number {
  if (!Number.isFinite(n)) return 8;
  return Math.max(CUSTOM_MIN_POOL, Math.min(CUSTOM_MAX_POOL, Math.round(n)));
}

export function createDefaultCustomConfig(poolSize = 10): BracketCustomConfig {
  return {
    poolSize: clampPoolSize(poolSize),
    defaultPodSize: 2,
    roundRules: {},
    scoringMode: 'single',
    pinnedSlots: [],
  };
}

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

export function getCustomRoundLabel(roundIndex: number, totalRounds: number): string {
  const fromEnd = totalRounds - 1 - roundIndex;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semifinals';
  if (fromEnd === 2) return 'Quarterfinals';
  return `Round ${roundIndex + 1}`;
}

export function getCustomShortLabel(roundIndex: number, totalRounds: number): string {
  const fromEnd = totalRounds - 1 - roundIndex;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semis';
  if (fromEnd === 2) return 'QF';
  return `R${roundIndex + 1}`;
}

function splitIntoPods(
  count: number,
  podSize: BracketPodSize,
  isRound0: boolean,
  hasLaterPreSeeds: boolean,
  forcedByes: number
): { matchSizes: number[]; byeCount: number } {
  if (count <= 0) return { matchSizes: [], byeCount: 0 };
  if (count === 1) return { matchSizes: [], byeCount: 1 };

  const minByes = Math.min(forcedByes, Math.max(0, count - 2));

  // Classic power-of-2 bye allocation when playing pure 2-way elimination
  if (podSize === 2 && isRound0 && !hasLaterPreSeeds) {
    const target = nextPowerOfTwo(count);
    const naturalByes = target - count;
    const byeCount = Math.max(naturalByes, minByes);
    const remaining = count - byeCount;
    if (remaining === 0) return { matchSizes: [], byeCount };
    const matchSizes: number[] = [];
    for (let rem = remaining; rem > 0; ) {
      if (rem === 3) {
        matchSizes.push(2);
        return { matchSizes, byeCount: byeCount + 1 };
      }
      matchSizes.push(2);
      rem -= 2;
    }
    return { matchSizes, byeCount };
  }

  let byeCount = minByes;
  let remaining = count - byeCount;
  const matchSizes: number[] = [];

  if (remaining <= podSize) {
    if (remaining >= 2) matchSizes.push(remaining);
    else if (remaining === 1) byeCount += 1;
    return { matchSizes, byeCount };
  }

  const full = Math.floor(remaining / podSize);
  const rem = remaining % podSize;
  for (let i = 0; i < full; i++) matchSizes.push(podSize);
  if (rem === 1) {
    byeCount += 1;
  } else if (rem >= 2) {
    matchSizes.push(rem);
  }
  return { matchSizes, byeCount };
}

export function planCustomBracket(config: BracketCustomConfig): CustomBracketPlan {
  const poolSize = clampPoolSize(config.poolSize);
  const preSeedByRound = new Map<number, number>();
  let autoByePins = 0;

  for (const pin of config.pinnedSlots) {
    if (pin.mode === 'auto-bye') autoByePins += 1;
    if (pin.mode === 'round-seed' && typeof pin.targetRound === 'number' && pin.targetRound >= 1) {
      const r = Math.min(4, Math.floor(pin.targetRound));
      preSeedByRound.set(r, (preSeedByRound.get(r) || 0) + 1);
    }
  }

  const totalPreSeeded = Array.from(preSeedByRound.values()).reduce((a, b) => a + b, 0);
  const maxPreSeedRound = preSeedByRound.size > 0 ? Math.max(...preSeedByRound.keys()) : 0;
  let incoming = Math.max(0, poolSize - totalPreSeeded);
  if (incoming === 0 && maxPreSeedRound > 0) incoming = 0;

  const rawRounds: Array<Omit<PlannedRound, 'label' | 'shortLabel'>> = [];

  for (let r = 0; r < 8; r++) {
    const preSeededCount = preSeedByRound.get(r) || 0;
    const totalEntrants = incoming + preSeededCount;
    const hasLaterPreSeeds = r < maxPreSeedRound;

    if (totalEntrants <= 1 && !hasLaterPreSeeds) break;

    const rule: BracketRoundRule = config.roundRules[r] || {
      podSize: config.defaultPodSize,
      advancers: 1,
    };
    const effectivePodSize: BracketPodSize =
      totalEntrants <= 2 ? 2 : totalEntrants === 3 && rule.podSize >= 3 ? 3 : rule.podSize;
    const effectiveAdvancers: BracketAdvancers =
      effectivePodSize <= 2 || totalEntrants <= effectivePodSize ? 1 : rule.advancers;

    const { matchSizes, byeCount } = splitIntoPods(
      totalEntrants,
      effectivePodSize,
      r === 0,
      hasLaterPreSeeds,
      r === 0 ? autoByePins : 0
    );

    const isFinalCandidate = !hasLaterPreSeeds && matchSizes.length === 1 && byeCount === 0;
    const advPerPod: BracketAdvancers = isFinalCandidate ? 1 : effectiveAdvancers;
    const outgoingSlots =
      byeCount + matchSizes.reduce((acc, sz) => acc + Math.min(advPerPod, Math.max(1, sz - 1)), 0);

    rawRounds.push({
      roundIndex: r,
      entrantsCount: totalEntrants,
      preSeededCount,
      matchSizes,
      podSize: effectivePodSize,
      advancersPerPod: advPerPod,
      byeCount,
      outgoingSlots,
    });

    incoming = outgoingSlots;
    if (incoming <= 1 && !hasLaterPreSeeds) break;
  }

  // Fallback safety: if poolSize >= 2 and somehow no rounds planned
  if (rawRounds.length === 0) {
    rawRounds.push({
      roundIndex: 0,
      entrantsCount: poolSize,
      preSeededCount: 0,
      matchSizes: [poolSize],
      podSize: Math.min(4, Math.max(2, poolSize)) as BracketPodSize,
      advancersPerPod: 1,
      byeCount: 0,
      outgoingSlots: 1,
    });
  }

  const totalRounds = rawRounds.length;
  const rounds: PlannedRound[] = rawRounds.map((rd, idx) => ({
    ...rd,
    label: getCustomRoundLabel(idx, totalRounds),
    shortLabel: getCustomShortLabel(idx, totalRounds),
  }));

  const totalMatches = rounds.reduce((sum, rd) => sum + rd.matchSizes.length, 0);
  const totalByes = rounds.reduce((sum, rd) => sum + rd.byeCount, 0);
  return { poolSize, rounds, totalMatches, totalByes };
}

export function wireCustomMatchGraph(plan: CustomBracketPlan, blindMode: boolean): {
  matches: BracketMatch[];
  preSeedSlotsByRound: Map<number, Array<{ matchId: string; slotIndex: number }>>;
  byeMatchIdsByRound: Map<number, string[]>;
} {
  const matches: BracketMatch[] = [];
  const roundMatches: BracketMatch[][] = [];
  const preSeedSlotsByRound = new Map<number, Array<{ matchId: string; slotIndex: number }>>();
  const byeMatchIdsByRound = new Map<number, string[]>();

  for (const rd of plan.rounds) {
    const rList: BracketMatch[] = [];
    const byes: string[] = [];

    for (let m = 0; m < rd.matchSizes.length; m++) {
      const sz = rd.matchSizes[m];
      const adv: BracketAdvancers = rd.roundIndex === plan.rounds.length - 1
        ? 1
        : (Math.min(rd.advancersPerPod, Math.max(1, sz - 1)) as BracketAdvancers);
      const match: BracketMatch = {
        id: `r${rd.roundIndex}-m${m}`,
        roundIndex: rd.roundIndex,
        matchIndex: m,
        slotIds: Array.from({ length: sz }, () => null),
        slotA: null,
        slotB: null,
        advancersCount: adv,
        winnerIds: [],
        winnerId: null,
        nextRoutes: [],
        nextMatchId: null,
        nextSlot: null,
        revealed: !blindMode,
      };
      rList.push(match);
      matches.push(match);
    }

    for (let b = 0; b < rd.byeCount; b++) {
      const byeId = `r${rd.roundIndex}-bye${b}`;
      const match: BracketMatch = {
        id: byeId,
        roundIndex: rd.roundIndex,
        matchIndex: rd.matchSizes.length + b,
        slotIds: [null],
        slotA: null,
        slotB: null,
        advancersCount: 1,
        winnerIds: [],
        winnerId: null,
        isBye: true,
        nextRoutes: [],
        nextMatchId: null,
        nextSlot: null,
        revealed: true,
      };
      rList.push(match);
      byes.push(byeId);
      matches.push(match);
    }

    roundMatches.push(rList);
    if (byes.length > 0) byeMatchIdsByRound.set(rd.roundIndex, byes);
  }

  // Wire outgoing slots of round r into slots of round r + 1
  for (let r = 0; r < plan.rounds.length - 1; r++) {
    const rd = plan.rounds[r];
    const nextRd = plan.rounds[r + 1];
    const curList = roundMatches[r];
    const nextList = roundMatches[r + 1];

    const availableNextSlots: Array<{ match: BracketMatch; slotIndex: number }> = [];
    for (const nm of nextList) {
      for (let s = 0; s < nm.slotIds.length; s++) {
        availableNextSlots.push({ match: nm, slotIndex: s });
      }
    }

    // Reserve tail slots in next round for pre-seeded pinned contenders
    const reservedCount = Math.min(nextRd.preSeededCount, availableNextSlots.length);
    const feedSlots = availableNextSlots.slice(0, availableNextSlots.length - reservedCount);
    const reserved = availableNextSlots.slice(availableNextSlots.length - reservedCount);
    if (reserved.length > 0) {
      preSeedSlotsByRound.set(
        r + 1,
        reserved.map((sl) => ({ matchId: sl.match.id, slotIndex: sl.slotIndex }))
      );
    }

    // Distribute bye winners evenly or first, interleaving so top-round byes meet play-in winners
    let cursor = 0;
    const assignRoute = (source: BracketMatch) => {
      const needed = source.isBye ? 1 : source.advancersCount;
      const routes: BracketMatchRoute[] = [];
      for (let k = 0; k < needed && cursor < feedSlots.length; k++) {
        const dst = feedSlots[cursor++];
        routes.push({ nextMatchId: dst.match.id, nextSlotIndex: dst.slotIndex });
      }
      source.nextRoutes = routes;
      if (routes[0]) {
        source.nextMatchId = routes[0].nextMatchId;
        source.nextSlot = routes[0].nextSlotIndex === 0 ? 'a' : 'b';
      }
    };

    // Pair bye slots with play-in matches cleanly: alternate from front & back
    const nonByes = curList.filter((m) => !m.isBye);
    const byes = curList.filter((m) => m.isBye);
    const ordered: BracketMatch[] = [];
    let bi = 0;
    let mi = 0;
    while (bi < byes.length || mi < nonByes.length) {
      if (bi < byes.length) ordered.push(byes[bi++]);
      if (mi < nonByes.length) ordered.push(nonByes[mi++]);
    }
    ordered.forEach(assignRoute);
    void rd;
  }

  return { matches, preSeedSlotsByRound, byeMatchIdsByRound };
}
