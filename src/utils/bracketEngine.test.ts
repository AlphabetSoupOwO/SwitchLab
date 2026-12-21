import test from 'node:test';
import assert from 'node:assert/strict';
import type { SwitchProfile } from '../types/switch';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import {
  advanceBracketWinner,
  computeBracketSummary,
  createBracketState,
  getBracketRoundCount,
  undoLastBracketPick,
} from './bracketEngine';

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
