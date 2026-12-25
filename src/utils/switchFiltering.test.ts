import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { DEFAULT_REPO_FILTERS, countActiveRepoFilters } from '../types/filter';
import type { SwitchProfile } from '../types/switch';
import { estimateSwitchCostTier } from './costPredictor';
import { cullDuplicateSwitches } from './switchDeduplicator';
import { computeFacetCounts, filterAndSortSwitchesAdvanced } from './switchFiltering';
import { getPinSortRank } from './switchFilterMatchers';

function loadRealCatalog(): SwitchProfile[] {
  const defPath = path.resolve(process.cwd(), 'public/data/default-switches.json');
  const raw = JSON.parse(fs.readFileSync(defPath, 'utf8')) as { switches: SwitchProfile[] };
  return cullDuplicateSwitches(raw.switches).switches;
}

test('cost tier filtering and sorting order switches deterministically from Budget to Boutique', () => {
  const catalog = loadRealCatalog();
  const budget = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, costTiers: [1] }, []);
  assert.ok(budget.length > 0);
  assert.ok(budget.every((sw) => estimateSwitchCostTier(sw).tier === 1));

  const multiCost = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, costTiers: [1, 5] }, []);
  assert.ok(multiCost.every((sw) => [1, 5].includes(estimateSwitchCostTier(sw).tier)));
  assert.ok(multiCost.length > budget.length);

  const asc = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, sortBy: 'cost-low' }, []);
  const desc = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, sortBy: 'cost-high' }, []);
  for (let i = 1; i < asc.length; i++) {
    assert.ok(estimateSwitchCostTier(asc[i]).tier >= estimateSwitchCostTier(asc[i - 1]).tier);
    assert.ok(estimateSwitchCostTier(desc[i]).tier <= estimateSwitchCostTier(desc[i - 1]).tier);
  }
});

test('pin filtering includes merged 3-pin & 5-pin varieties and pin sorting ranks cleanly', () => {
  const catalog = loadRealCatalog();
  const both = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, pins: ['both'] }, []);
  assert.ok(both.length >= 1, 'Expected merged 3-pin & 5-pin switches');
  for (const sw of both) {
    assert.ok(sw.mergedVariants?.mountPins.includes('3-pin') && sw.mergedVariants?.mountPins.includes('5-pin'));
  }

  const has3 = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, pins: ['3-pin'] }, []);
  assert.ok(has3.length > both.length);
  for (const sw of both) assert.ok(has3.some((x) => x.id === sw.id), `Expected ${sw.name} in 3-pin results`);

  const pins3First = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, sortBy: 'pins-3' }, []);
  for (let i = 1; i < pins3First.length; i++) {
    assert.ok(getPinSortRank(pins3First[i], 'pins-3') >= getPinSortRank(pins3First[i - 1], 'pins-3'));
  }
  const pins5First = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, sortBy: 'pins-5' }, []);
  for (let i = 1; i < pins5First.length; i++) {
    assert.ok(getPinSortRank(pins5First[i], 'pins-5') >= getPinSortRank(pins5First[i - 1], 'pins-5'));
  }
});

test('stacking multiple filters applies OR within groups and AND across groups with live facet counts', () => {
  const catalog = loadRealCatalog();
  const stacked = {
    ...DEFAULT_REPO_FILTERS,
    types: ['linear', 'tactile'] as Array<'linear' | 'tactile'>,
    sounds: ['thock', 'creamy'] as Array<'thock' | 'creamy'>,
    costTiers: [1, 2] as Array<1 | 2>,
    lubes: ['lubed'] as Array<'lubed'>,
  };
  const results = filterAndSortSwitchesAdvanced(catalog, stacked, []);
  assert.ok(results.length > 0);
  for (const sw of results) {
    assert.ok(sw.type === 'linear' || sw.type === 'tactile');
    assert.ok(sw.soundProfile === 'thock' || sw.soundProfile === 'creamy');
    assert.ok([1, 2].includes(estimateSwitchCostTier(sw).tier));
    const hasLubed = sw.mergedVariants?.factoryLubedOptions ? sw.mergedVariants.factoryLubedOptions.includes(true) : sw.factoryLubed;
    assert.ok(hasLubed);
  }

  const facets = computeFacetCounts(catalog, stacked, []);
  assert.equal(facets.types.linear + facets.types.tactile, results.length);
  assert.equal(facets.costTiers[1] + facets.costTiers[2], results.length);
  assert.equal(countActiveRepoFilters(stacked), 7);
});

test('merged dry & lubed switches match dry, lubed, and both lube filters', () => {
  const catalog = loadRealCatalog();
  const bothLube = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, lubes: ['both'] }, []);
  assert.ok(bothLube.length >= 1, 'Expected at least one merged dry & lubed switch');
  const lubed = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, lubes: ['lubed'] }, []);
  const dry = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, lubes: ['dry'] }, []);
  for (const sw of bothLube) {
    assert.ok(lubed.some((x) => x.id === sw.id));
    assert.ok(dry.some((x) => x.id === sw.id));
  }
});

test('sort groups contain unique deduplicated dBA options and execute cleanly', async () => {
  const { SORT_GROUPS, getSortShortLabel } = await import('./filterOptions');
  const catalog = loadRealCatalog();
  const options = SORT_GROUPS.flatMap((g) => g.options);
  const ids = options.map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length, 'Sort option ids must be unique');
  const dbaOptions = options.filter((o) => o.label.toLowerCase().includes('dba'));
  assert.equal(dbaOptions.length, 2, 'Expected exactly one quietest and one loudest dBA sort');
  assert.ok(!ids.includes('quietness' as typeof ids[number]), 'Redundant quietness sort should be removed');
  for (const opt of options) {
    const sorted = filterAndSortSwitchesAdvanced(catalog, { ...DEFAULT_REPO_FILTERS, sortBy: opt.id }, []);
    assert.equal(sorted.length, catalog.length);
    assert.ok(getSortShortLabel(opt.id).length > 0);
  }
});
