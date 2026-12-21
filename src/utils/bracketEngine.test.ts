import test from 'node:test';
import assert from 'node:assert/strict';
import type { SwitchProfile } from '../types/switch';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import {
  advanceBracketWinner,
  advanceBracketWinners,
  computeBracketSummary,
  createBracketState,
  getBracketRoundCount,
  recordSeriesWin,
  submitMatchPoints,
  undoLastBracketPick,
} from './bracketEngine';
import { planCustomBracket } from './bracketCustomPlanner';
import { evaluatePointsMatch } from './bracketScoring';

function makeSwitch(id: string, name: string, overall: number, pricePerSwitchUsd: number): SwitchProfile {
  return {
    id,
    name,
    brand: 'Test',
    type: 'linear',
    soundProfile: 'thock',
    actuationForce: 45,
    bottomOutForce: 60,
    preTravel: 2.0,
    totalTravel: 4.0,
    springSpec: '15mm',
    mountPins: '5-pin',
    stemMaterial: 'POM',
    topHousing: 'Nylon',
    bottomHousing: 'Nylon',
    factoryLubed: true,
    pricePerSwitchUsd,
    colors: { stem: '#fff', topHousing: '#333', bottomHousing: '#222', housingOpacity: 0.9 },
    description: '',
    sourceOrigin: 'curated',
    forceCurve: [{ mm: 0, gf: 30 }, { mm: 4, gf: 60 }],
    acousticSignature: {
      fundamentalHz: 200, clickHz: 1400, bottomOutHz: 500, topOutHz: 1500,
      decayMs: 36, scratchFactor: 0.1, pingFactor: 0.08, clickPresence: 0.25, thockBias: 0.72,
    },
    ratings: {
      overall, smoothness: overall, warmth: overall, crispness: 60, control: overall, stockReadiness: overall,
      tierGrade: overall >= 90 ? 'S' : overall >= 84 ? 'A+' : overall >= 78 ? 'A' : 'B',
      source: 'spec-model', basisNote: 'test',
    },
    providers: [{
      providerId: 'switchlab-dsp',
      providerName: 'SwitchLab Physical DSP',
      micSetup: 'Synthetic',
      boardContext: 'Lab',
      sourceUrl: '',
      scrapedAt: '2026-01-01',
      isVerifiedLive: true,
    }],
  };
}

test('createBracketState builds exact reverse-tree match topology for 4, 8, and 16 contenders', () => {
  for (const size of [4, 8, 16] as const) {
    const ids = Array.from({ length: size }, (_, i) => `sw-${i}`);
    const state = createBracketState({
      size, seedMode: 'random', filterType: 'all', filterSound: 'all',
      blindMode: false, modPolicy: 'locked', switchIds: ids,
    });
    assert.equal(state.contenders.length, size);
    assert.equal(state.matches.length, size - 1);
    assert.equal(getBracketRoundCount(size), Math.log2(size));
    assert.equal(state.activeMatchId, 'r0-m0');
    const finalMatch = state.matches[state.matches.length - 1];
    assert.equal(finalMatch.nextMatchId, null);
  }
});

test('advanceBracketWinner promotes winners, finishes cleanly, and detects rating/tier upsets', () => {
  const switches = [
    makeSwitch('s1', 'Budget Champ', 74, 0.25),
    makeSwitch('s2', 'Boutique King', 92, 1.15),
    makeSwitch('s3', 'Mid Runner', 80, 0.42),
    makeSwitch('s4', 'Entry Linear', 76, 0.30),
  ];
  const swMap = new Map(switches.map((s) => [s.id, s]));

  let state = createBracketState({
    size: 4, seedMode: 'manual', filterType: 'all', filterSound: 'all',
    blindMode: true, modPolicy: 'locked', switchIds: switches.map((s) => s.id),
  });

  // Semi 1: c-1 (74, $) beats c-2 (92, $$$$$) => both rating + tier upset
  state = advanceBracketWinner(state, 'r0-m0', 'c-1');
  assert.equal(state.matches[2].slotA, 'c-1');
  assert.equal(state.activeMatchId, 'r0-m1');
  assert.equal(state.completed, false);

  // Semi 2: c-3 beats c-4
  state = advanceBracketWinner(state, 'r0-m1', 'c-3');
  assert.equal(state.matches[2].slotB, 'c-3');
  assert.equal(state.activeMatchId, 'r1-m0');

  // Final: c-1 beats c-3 => rating upset (74 vs 80)
  state = advanceBracketWinner(state, 'r1-m0', 'c-1');
  assert.equal(state.completed, true);
  assert.equal(state.activeMatchId, null);

  const summary = computeBracketSummary(state, swMap);
  assert.ok(summary);
  assert.equal(summary.winnerId, 'c-1');
  assert.equal(summary.runnerUpId, 'c-3');
  assert.equal(summary.upsets.length, 2);
  assert.equal(summary.upsets[0].reason, 'both');
  assert.equal(summary.upsets[1].reason, 'rating');

  // Undo from completed summary restores Final cleanly
  const undone = undoLastBracketPick(state);
  assert.equal(undone.completed, false);
  assert.equal(undone.activeMatchId, 'r1-m0');
  assert.equal(undone.history.length, 2);
  assert.equal(undone.matches[2].winnerId, null);
  assert.equal(DEFAULT_MOD_RACK.bypassed, false);
});

test('undoLastBracketPick clears promoted slot in next round and restores blind state', () => {
  let state = createBracketState({
    size: 4, seedMode: 'random', filterType: 'all', filterSound: 'all',
    blindMode: true, modPolicy: 'locked', switchIds: ['a', 'b', 'c', 'd'],
  });
  state = advanceBracketWinner(state, 'r0-m0', 'c-2');
  assert.equal(state.matches[2].slotA, 'c-2');
  assert.equal(state.matches[0].revealed, true);

  const undone = undoLastBracketPick(state);
  assert.equal(undone.matches[0].winnerId, null);
  assert.equal(undone.matches[0].revealed, false);
  assert.equal(undone.matches[2].slotA, null);
  assert.equal(undone.activeMatchId, 'r0-m0');
});

test('custom arbitrary pools (5, 6, 10, 13, 25) auto-assign top-round byes and resolve cleanly to 1 champion', () => {
  for (const poolSize of [5, 6, 10, 13, 25]) {
    const plan = planCustomBracket({
      poolSize, defaultPodSize: 2, roundRules: {}, scoringMode: 'single', pinnedSlots: [],
    });
    assert.ok(plan.totalByes > 0, `Expected automatic byes for poolSize=${poolSize}`);
    assert.equal(plan.totalMatches, poolSize - 1);

    let state = createBracketState({
      size: poolSize, seedMode: 'random', filterType: 'all', filterSound: 'all',
      blindMode: true, modPolicy: 'locked',
      switchIds: Array.from({ length: poolSize }, (_, i) => `sw-${i}`),
      customConfig: { poolSize, defaultPodSize: 2, roundRules: {}, scoringMode: 'single', pinnedSlots: [] },
    });

    let steps = 0;
    while (!state.completed && steps++ < 40) {
      const m = state.matches.find((item) => item.id === state.activeMatchId);
      assert.ok(m, `Expected active match for poolSize=${poolSize}`);
      state = advanceBracketWinner(state, m.id, m.slotIds[0]!);
    }
    assert.equal(state.completed, true, `Bracket did not complete for poolSize=${poolSize}`);
    const summary = computeBracketSummary(state, new Map());
    assert.ok(summary);
    assert.equal(summary.totalByes, plan.totalByes);
  }
});

test('custom multi-switch 4-way pods advancing top 2 converge to a single champion', () => {
  const switchIds = Array.from({ length: 12 }, (_, i) => `s-${i}`);
  let state = createBracketState({
    size: 12, seedMode: 'manual', filterType: 'all', filterSound: 'all',
    blindMode: false, modPolicy: 'locked', switchIds,
    customConfig: {
      poolSize: 12,
      defaultPodSize: 2,
      roundRules: {
        0: { podSize: 4, advancers: 2 }, // 3 pods of 4 -> 6
        1: { podSize: 3, advancers: 1 }, // 2 pods of 3 -> 2
        2: { podSize: 2, advancers: 1 }, // Final -> 1
      },
      scoringMode: 'single',
      pinnedSlots: [],
    },
  });

  // Round 0: pick top 2 from each 4-way pod
  for (let i = 0; i < 3; i++) {
    const m = state.matches.find((x) => x.id === state.activeMatchId)!;
    assert.equal(m.slotIds.length, 4);
    assert.equal(m.advancersCount, 2);
    state = advanceBracketWinners(state, m.id, [m.slotIds[0]!, m.slotIds[1]!]);
  }
  // Round 1: pick top 1 from each 3-way pod
  for (let i = 0; i < 2; i++) {
    const m = state.matches.find((x) => x.id === state.activeMatchId)!;
    assert.equal(m.slotIds.length, 3);
    assert.equal(m.advancersCount, 1);
    state = advanceBracketWinners(state, m.id, [m.slotIds[0]!]);
  }
  // Final: 2-way
  const finalM = state.matches.find((x) => x.id === state.activeMatchId)!;
  assert.equal(finalM.slotIds.length, 2);
  state = advanceBracketWinners(state, finalM.id, [finalM.slotIds[1]!]);
  assert.equal(state.completed, true);
});

test('pinned auto-bye, fixed Round 1 slot, and pre-seeded later-round switches honor placement', () => {
  const switchIds = ['p-r1', 'p-bye', 'p-semi', 's4', 's5', 's6'];
  const state = createBracketState({
    size: 6, seedMode: 'manual', filterType: 'all', filterSound: 'all',
    blindMode: false, modPolicy: 'locked', switchIds,
    customConfig: {
      poolSize: 6,
      defaultPodSize: 2,
      roundRules: {},
      scoringMode: 'single',
      pinnedSlots: [
        { switchId: 'p-r1', mode: 'round1', slotIndex: 0 },
        { switchId: 'p-bye', mode: 'auto-bye' },
        { switchId: 'p-semi', mode: 'round-seed', targetRound: 1 },
      ],
    },
  });

  const entryBySwitch = new Map(state.contenders.map((c) => [c.switchId, c.entryId]));
  const r0Match = state.matches.find((m) => m.id === 'r0-m0')!;
  assert.equal(r0Match.slotIds[0], entryBySwitch.get('p-r1'));
  const byeEntry = entryBySwitch.get('p-bye');
  assert.ok(state.matches.some((m) => m.isBye && m.slotIds[0] === byeEntry && m.winnerId === byeEntry));
  const semiEntry = entryBySwitch.get('p-semi');
  assert.ok(state.matches.some((m) => m.roundIndex >= 1 && m.slotIds.includes(semiEntry!)));
});

test('points scoring detects cutoff ties and Best-of-3 series supports single-game Undo', () => {
  const ids = ['a', 'b', 'c', 'd'];
  let ptsState = createBracketState({
    size: 4, seedMode: 'manual', filterType: 'all', filterSound: 'all',
    blindMode: true, modPolicy: 'locked', switchIds: ids,
    customConfig: { poolSize: 4, defaultPodSize: 2, roundRules: {}, scoringMode: 'points', pinnedSlots: [] },
  });
  const m0 = ptsState.matches[0];
  const tied = evaluatePointsMatch(m0, {
    'c-1': { sound: 7, feel: 7, return: 6 },
    'c-2': { sound: 6, feel: 7, return: 7 },
  });
  assert.equal(tied.hasTieAtCutoff, true);
  assert.deepEqual(tied.tiedEntryIds.sort(), ['c-1', 'c-2']);

  ptsState = submitMatchPoints(ptsState, m0.id, {
    'c-1': { sound: 9, feel: 8, return: 8 },
    'c-2': { sound: 5, feel: 5, return: 5 },
  }, ['c-1']);
  assert.equal(ptsState.matches[0].winnerId, 'c-1');

  let bo3State = createBracketState({
    size: 4, seedMode: 'manual', filterType: 'all', filterSound: 'all',
    blindMode: true, modPolicy: 'locked', switchIds: ids,
    customConfig: { poolSize: 4, defaultPodSize: 2, roundRules: {}, scoringMode: 'bo3', pinnedSlots: [] },
  });
  bo3State = recordSeriesWin(bo3State, 'r0-m0', 'c-2');
  assert.equal(bo3State.matches[0].winnerId, null);
  assert.equal(bo3State.matches[0].seriesWins?.['c-2'], 1);

  const reverted = undoLastBracketPick(bo3State);
  assert.equal(reverted.matches[0].seriesWins?.['c-2'] || 0, 0);

  bo3State = recordSeriesWin(bo3State, 'r0-m0', 'c-2');
  assert.equal(bo3State.matches[0].winnerId, 'c-2');
  assert.equal(bo3State.activeMatchId, 'r0-m1');
});

