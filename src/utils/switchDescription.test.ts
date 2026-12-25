import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { INITIAL_SWITCHES } from '../data/switches';
import type { SwitchProfile } from '../types/switch';
import { buildAutonomousDescription } from './switchDescription';
import { isLegacyAutoDescription } from './switchDescriptionHelpers';
import { getSwitchQuickSummary } from './switchSummary';

const JARGON_RE = /undefined|null|\bHz\b|\bms\b|unspecified|benchmark index|raw community score|\(\d+g\/\d+g\)|all-unspecified|standard nylon/i;

test('all non-curated catalog switches produce snappy, jargon-free human summaries', () => {
  const defPath = path.resolve(process.cwd(), 'public/data/default-switches.json');
  const fcPath = path.resolve(process.cwd(), 'public/data/force-curves.json');
  const defJson = JSON.parse(fs.readFileSync(defPath, 'utf8')) as { switches: SwitchProfile[] };
  const fcJson = JSON.parse(fs.readFileSync(fcPath, 'utf8')) as { curves?: Record<string, SwitchProfile['forceCurve']> };

  const nonCurated = defJson.switches.filter((sw) => sw.sourceOrigin !== 'curated');
  assert.ok(nonCurated.length > 500);

  for (const sw of nonCurated) {
    const hydrated = { ...sw, forceCurve: fcJson.curves?.[sw.id] || sw.forceCurve };
    const desc = buildAutonomousDescription(hydrated);
    const words = desc.split(/\s+/).length;
    assert.ok(!JARGON_RE.test(desc), `Jargon found for ${sw.name}: ${desc}`);
    assert.ok(words >= 6 && words <= 20, `Unexpected length (${words} words) for ${sw.name}: ${desc}`);
    assert.ok(!/\b(dry)\b.*\b(dry)\b/i.test(desc), `Repeated 'dry' for ${sw.name}: ${desc}`);
    assert.ok(!/\bdampened\b.*\bdampened\b/i.test(desc), `Repeated 'dampened' for ${sw.name}: ${desc}`);
    assert.ok(!/\bin\b.+\bin\b/i.test(desc), `Double 'in' for ${sw.name}: ${desc}`);
    assert.ok(!isLegacyAutoDescription(desc), `Matched legacy regex for ${sw.name}: ${desc}`);
  }
});

test('summaries stay honest about unverified bump shapes, polymers, and scorecard claims', () => {
  const base = INITIAL_SWITCHES[0];

  // Unknown polymers must never be invented or printed as Unspecified
  const unknownMat = buildAutonomousDescription({
    ...base,
    id: 'unknown-mat-test',
    name: 'Mystery Tactile',
    type: 'tactile',
    soundProfile: 'creamy',
    stemMaterial: 'Unspecified',
    topHousing: 'Unspecified',
    bottomHousing: 'Unspecified',
    factoryLubed: false,
    scrapedMetadata: undefined,
  });
  assert.ok(!/unspecified|pom|nylon|pc\b|p-bump|d-bump/i.test(unknownMat), `Dishonest claim in: ${unknownMat}`);

  // No scorecard -> must never mention review scores
  assert.ok(!/review|score/i.test(unknownMat), `Invented review claim in: ${unknownMat}`);

  // Low wobble score -> caution phrasing, never 'tight wobble'
  const lowWobble = buildAutonomousDescription({
    ...base,
    id: 'low-wobble-test',
    name: 'Loose Linear',
    type: 'linear',
    scrapedMetadata: {
      sourceRepos: [],
      scorecardBreakdown: [{ metric: 'Wobble', value: 11, max: 25 }],
    },
  });
  assert.ok(/looser wobble|stem play/i.test(lowWobble), `Expected looser wobble cue: ${lowWobble}`);
  assert.ok(!/tight wobble|low-wobble|solid stem stability/i.test(lowWobble));

  // Explicit high wobble score -> positive wobble cue
  const highWobble = buildAutonomousDescription({
    ...base,
    id: 'high-wobble-test',
    name: 'Tight Linear',
    type: 'linear',
    scrapedMetadata: {
      sourceRepos: [],
      scorecardBreakdown: [{ metric: 'Wobble', value: 23, max: 25 }],
    },
  });
  assert.ok(/tight wobble|low-wobble|stem stability/i.test(highWobble), `Expected tight wobble cue: ${highWobble}`);

  // Short-travel switch without long-pole label should say short-travel, not long-pole
  const shortTravel = buildAutonomousDescription({
    ...base,
    id: 'short-travel-test',
    name: 'Speed Linear',
    type: 'linear',
    stemMaterial: 'Unspecified',
    totalTravel: 3.4,
    preTravel: 1.2,
    scrapedMetadata: undefined,
  });
  assert.ok(/short-travel/i.test(shortTravel), `Expected short-travel label: ${shortTravel}`);
  assert.ok(!/long-pole/i.test(shortTravel));
});

test('getSwitchQuickSummary upgrades legacy cached auto-descriptions while preserving curated copy', () => {
  const curated = INITIAL_SWITCHES[0];
  assert.equal(getSwitchQuickSummary(curated).shortDesc, curated.description);

  const legacySw: SwitchProfile = {
    ...INITIAL_SWITCHES[1],
    id: 'legacy-cached-sw',
    name: 'Cached Cherry Green',
    type: 'clicky',
    soundProfile: 'crisp',
    stemMaterial: 'Unspecified',
    topHousing: 'Unspecified',
    bottomHousing: 'Unspecified',
    description:
      'Balanced mid-weight click-jacket clicky (50g/62g) with sharp 3720 Hz click-jacket snap, 4.0mm full travel, and crisp dry stock texture in a Unspecified / All-Unspecified build.',
  };
  const upgraded = getSwitchQuickSummary(legacySw).shortDesc;
  assert.ok(!JARGON_RE.test(upgraded), `Legacy description was not upgraded: ${upgraded}`);
  assert.ok(/click-jacket clicky/i.test(upgraded));
});
