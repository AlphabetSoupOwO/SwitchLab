import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_ANSWERS } from '../data/quizSteps';
import { MODDING_TRADEOFF_TRIVIA } from '../data/moddingTriviaBank';
import { INITIAL_SWITCHES } from '../data/switches';
import { generateNerdTriviaQuestion } from './nerdTriviaGenerator';
import { computeQuizRecommendations } from './quizRecommendations';
import { generateSwitchTriviaQuestion } from './switchTriviaGenerator';

test('Top 3 Switch Finder recommendations have zero duplicate bullet lines', () => {
  const scenarios = [
    DEFAULT_ANSWERS,
    { ...DEFAULT_ANSWERS, soundGoal: 'clack' as const, feelType: 'linear' as const, weightClass: 'heavy' as const },
    { ...DEFAULT_ANSWERS, soundGoal: 'muted' as const, environment: 'office' as const, feelType: 'tactile' as const },
    { ...DEFAULT_ANSWERS, soundGoal: 'marbly' as const, feelType: 'tactile' as const, weightClass: 'medium' as const },
  ];

  for (const ans of scenarios) {
    const recs = computeQuizRecommendations(INITIAL_SWITCHES, ans, 0);
    assert.equal(recs.bestMatches.length, 3, 'Should return 3 top matches');
    const seen = new Set<string>();
    for (const match of recs.bestMatches) {
      assert.equal(match.reasons.length, 3, `${match.switchProfile.name} should have 3 reasons`);
      for (const reason of match.reasons) {
        const key = reason.trim().toLowerCase();
        assert.equal(seen.has(key), false, `Duplicate bullet across Top 3: "${reason}"`);
        seen.add(key);
      }
    }
  }
});

test('Modding trade-off trivia bank covers all 4 core themes with valid answers', () => {
  assert.ok(MODDING_TRADEOFF_TRIVIA.length >= 12);
  const cats = new Set(MODDING_TRADEOFF_TRIVIA.map((q) => q.category));
  assert.ok(cats.has('Modding · Housing & Plate'));
  assert.ok(cats.has('Modding · Lube Caveat'));
  assert.ok(cats.has('Modding · Film Caveat'));
  assert.ok(cats.has('Modding · Stem-Pole Geometry'));
  assert.ok(cats.has('Blind-Test Trap'));

  for (const q of MODDING_TRADEOFF_TRIVIA) {
    assert.equal(q.options.includes(q.correctAnswer), true, `${q.id} answer missing from options`);
    assert.equal(new Set(q.options).size, q.options.length, `${q.id} has duplicate options`);
  }
});

test('Switch Trivia and Pure Nerds Lab generate valid, grounded questions', () => {
  const usedSwitch = new Set<string>();
  const usedNerd = new Set<string>();

  for (let i = 0; i < 20; i++) {
    const sq = generateSwitchTriviaQuestion(INITIAL_SWITCHES, i % 2 === 0 ? 'medium' : 'hard', i, usedSwitch);
    assert.ok(sq, `Switch Trivia round ${i} returned null`);
    assert.ok(sq.options.includes(sq.correctAnswer), `Switch Trivia ${sq.id} answer not in options`);

    const nq = generateNerdTriviaQuestion(INITIAL_SWITCHES, i % 2 === 0 ? 'medium' : 'hard', i, usedNerd);
    assert.ok(nq, `Nerd Lab round ${i} returned null`);
    assert.ok(nq.options.includes(nq.correctAnswer), `Nerd Lab ${nq.id} answer not in options`);
    assert.equal(new Set(nq.options).size, nq.options.length, `Nerd Lab ${nq.id} has duplicate options`);
    if (nq.category === 'Catalog Brand Telemetry') {
      assert.ok(nq.formula, 'Brand telemetry question should include explicit formula');
      assert.ok(
        nq.subjects.every((s) => s.metrics.some((m) => m.label.includes('f₀')) && s.metrics.some((m) => m.label.includes('Centroid'))),
        'Brand telemetry should show both f0 and Centroid explicitly'
      );
    }
  }
});
