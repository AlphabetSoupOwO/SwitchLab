import test from 'node:test';
import assert from 'node:assert/strict';
import type { SwitchProfile } from '../types/switch';
import { advanceBracketWinner, computeBracketSummary, createBracketState } from './bracketEngine';
import {
  buildBracketWinnerWinMap,
  extractBracketWinnerInput,
  recordBracketWinner,
  removeBracketWinner,
  unrecordBracketWinner,
} from './bracketWinners';

function makeMinimalSwitch(id: string, name: string): SwitchProfile {
  return {
    id,
    name,
    brand: 'TestBrand',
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
    pricePerSwitchUsd: 0.45,
    colors: { stem: '#fff', topHousing: '#333', bottomHousing: '#222', housingOpacity: 0.9 },
    description: '',
    sourceOrigin: 'curated',
    forceCurve: [{ mm: 0, gf: 30 }, { mm: 4, gf: 60 }],
    acousticSignature: {
      fundamentalHz: 200, clickHz: 1400, bottomOutHz: 500, topOutHz: 1500,
      decayMs: 36, scratchFactor: 0.1, pingFactor: 0.08, clickPresence: 0.25, thockBias: 0.72,
    },
    ratings: {
      overall: 85, smoothness: 85, warmth: 85, crispness: 70, control: 85, stockReadiness: 85,
      tierGrade: 'A+', source: 'spec-model', basisNote: 'test',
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

test('recordBracketWinner deduplicates by switchId, increments wins, and keeps newest first', () => {
  let list = recordBracketWinner([], {
    switchId: 'a', name: 'Switch A', brand: 'Brand', size: 4, blindMode: true, runnerUpName: 'Switch B',
  }, '2026-12-20T00:00:00.000Z');
  list = recordBracketWinner(list, {
    switchId: 'b', name: 'Switch B', brand: 'Brand', size: 8, blindMode: false, runnerUpName: 'Switch C',
  }, '2026-12-20T01:00:00.000Z');
  list = recordBracketWinner(list, {
    switchId: 'a', name: 'Switch A', brand: 'Brand', size: 16, blindMode: true, runnerUpName: 'Switch D',
  }, '2026-12-20T02:00:00.000Z');

  assert.equal(list.length, 2);
  assert.equal(list[0].switchId, 'a');
  assert.equal(list[0].wins, 2);
  assert.equal(list[0].size, 16);
  assert.equal(list[1].switchId, 'b');
  assert.equal(list[1].wins, 1);

  const map = buildBracketWinnerWinMap(list);
  assert.equal(map.get('a'), 2);
  assert.equal(map.get('b'), 1);

  list = unrecordBracketWinner(list, 'a');
  assert.equal(list.find((r) => r.switchId === 'a')?.wins, 1);

  list = unrecordBracketWinner(list, 'b');
  assert.equal(list.length, 1);
  assert.equal(list.find((r) => r.switchId === 'b'), undefined);
});

test('extractBracketWinnerInput extracts champion and runner-up metadata from completed bracket', () => {
  const switches = [
    makeMinimalSwitch('s1', 'Alpha'),
    makeMinimalSwitch('s2', 'Beta'),
    makeMinimalSwitch('s3', 'Gamma'),
    makeMinimalSwitch('s4', 'Delta'),
  ];
  const swMap = new Map(switches.map((s) => [s.id, s]));
  let state = createBracketState({
    size: 4, seedMode: 'manual', filterType: 'all', filterSound: 'all',
    blindMode: true, modPolicy: 'locked', switchIds: switches.map((s) => s.id),
  });
  state = advanceBracketWinner(state, 'r0-m0', 'c-1');
  state = advanceBracketWinner(state, 'r0-m1', 'c-3');
  state = advanceBracketWinner(state, 'r1-m0', 'c-3');

  const summary = computeBracketSummary(state, swMap);
  assert.ok(summary);
  const input = extractBracketWinnerInput(state, summary, swMap);
  assert.deepEqual(input, {
    switchId: 's3',
    name: 'Gamma',
    brand: 'TestBrand',
    size: 4,
    blindMode: true,
    runnerUpName: 'Alpha',
  });
});

test('removeBracketWinner deletes a switch completely regardless of win count', () => {
  let list = recordBracketWinner([], {
    switchId: 'x', name: 'Switch X', brand: 'B', size: 4, blindMode: false,
  }, '2026-12-20T00:00:00.000Z');
  list = recordBracketWinner(list, {
    switchId: 'x', name: 'Switch X', brand: 'B', size: 8, blindMode: true,
  }, '2026-12-20T01:00:00.000Z');
  list = recordBracketWinner(list, {
    switchId: 'y', name: 'Switch Y', brand: 'B', size: 4, blindMode: false,
  }, '2026-12-20T02:00:00.000Z');

  assert.equal(list.find((r) => r.switchId === 'x')?.wins, 2);
  const unchanged = removeBracketWinner(list, 'missing');
  assert.equal(unchanged, list);

  const removed = removeBracketWinner(list, 'x');
  assert.equal(removed.length, 1);
  assert.equal(removed[0].switchId, 'y');
});
