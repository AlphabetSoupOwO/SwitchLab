import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { mergeScrapedSwitchProfiles } from '../../server/catalogMergeHelpers';
import { INITIAL_SWITCHES } from '../data/switches';
import type { SwitchProfile } from '../types/switch';
import { cullDuplicateSwitches } from './switchDeduplicator';
import {
  formatLubeOptionsLabel,
  formatMountPinsLabel,
  hasMultipleMountPins,
  mergeVariantSpecs,
  pickClusterDisplayName,
} from './switchVariants';
import { hasNoiseNaming } from './switchDuplicateKey';

const makeSw = (overrides: Partial<SwitchProfile>): SwitchProfile => ({
  ...INITIAL_SWITCHES[0],
  sourceOrigin: 'scraped-theremingoat',
  communityScore: undefined,
  scrapedMetadata: undefined,
  ...overrides,
});

test('cullDuplicateSwitches preserves 3-pin and 5-pin varieties and strips pin suffixes from display name', () => {
  const threePin = makeSw({
    id: 'cherry-mx-hyperglide-brown-3-pin',
    name: 'Cherry MX Hyperglide Brown (3 Pin)',
    brand: 'Cherry',
    type: 'tactile',
    mountPins: '3-pin',
    actuationForce: 53,
    bottomOutForce: 67,
    factoryLubed: false,
    stemMaterial: 'POM',
    topHousing: 'Nylon PA66',
    bottomHousing: 'PA66 Nylon',
  });
  const fivePin = makeSw({
    id: 'cherry-mx-hyperglide-brown-5-pin',
    name: 'Cherry MX Hyperglide Brown (5 Pin)',
    brand: 'Cherry',
    type: 'tactile',
    mountPins: '5-pin',
    actuationForce: 53,
    bottomOutForce: 67,
    factoryLubed: false,
    stemMaterial: 'POM',
    topHousing: 'Nylon PA66',
    bottomHousing: 'PA66 Nylon',
  });

  const result = cullDuplicateSwitches([threePin, fivePin]);
  assert.equal(result.switches.length, 1);
  const winner = result.switches[0];
  assert.equal(winner.name, 'Cherry MX Hyperglide Brown');
  assert.deepEqual(winner.mergedVariants?.mountPins, ['3-pin', '5-pin']);
  assert.equal(hasMultipleMountPins(winner), true);
  assert.equal(formatMountPinsLabel(winner), '3-pin & 5-pin');
  assert.equal(formatMountPinsLabel(winner, true), '3/5-pin');

  const cluster = result.clusters[0];
  assert.ok(cluster.variantSummary.includes('3-pin & 5-pin'));
  assert.ok(cluster.culled[0].preservedSpecs.includes('5-pin'));
});

test('curated winners retain alternate pins, forces, travels, dry/lubed states, polymers, and keycap notes', () => {
  const curated = INITIAL_SWITCHES.find((s) => s.name === 'Cherry MX Blue')!;
  const absFivePin = makeSw({
    id: 'mv-cherrymx-blue-abs',
    name: 'Cherrymx Blue Abs',
    sourceOrigin: 'scraped-mechvibes',
    type: 'clicky',
    mountPins: '5-pin',
    actuationForce: 50,
    bottomOutForce: 62,
    preTravel: 2.0,
    totalTravel: 4.0,
    springSpec: '62g Stainless',
    factoryLubed: true,
    topHousing: 'Nylon PA66',
    bottomHousing: 'PA66 Nylon',
  });

  const res = cullDuplicateSwitches([curated, absFivePin]);
  assert.equal(res.switches.length, 1);
  const merged = res.switches[0];
  assert.equal(merged.name, 'Cherry MX Blue');
  assert.equal(merged.mountPins, curated.mountPins);
  assert.deepEqual(merged.mergedVariants?.mountPins, ['3-pin', '5-pin']);
  assert.deepEqual(merged.mergedVariants?.factoryLubedOptions, [false, true]);
  assert.equal(formatLubeOptionsLabel(merged), 'Dry & Factory-Lubed');
  assert.ok(merged.mergedVariants?.forcePairs?.includes('50g / 62g'));
  assert.ok(merged.mergedVariants?.travelPairs?.includes('2.0 / 4.0mm'));
  assert.ok(merged.mergedVariants?.springSpecs?.includes('62g Stainless'));
  assert.ok(merged.mergedVariants?.recordingNotes?.includes('ABS keycaps'));
  assert.ok(merged.mergedVariants?.polymers?.tops.includes('Nylon PA66'));
});

test('pickClusterDisplayName preserves MX branding over shorter stripped aliases', () => {
  const noisy = makeSw({ id: 'mv-mxblack-travel', name: 'Mxblack Travel', sourceOrigin: 'scraped-mechvibes' });
  const mxClean = makeSw({ id: 'cherry-mx-black-3-pin', name: 'Cherry MX Black (3 Pin)' });
  const bareClean = makeSw({ id: 'cherry-black', name: 'Cherry Black', sourceOrigin: 'scraped-switchdb' });

  const picked = pickClusterDisplayName(noisy, [bareClean, mxClean], hasNoiseNaming);
  assert.equal(picked.displayName, 'Cherry MX Black');
});

test('server mergeScrapedSwitchProfiles and mergeVariantSpecs preserve pin options idempotently', () => {
  const existing = makeSw({ id: 'same-id', name: 'Test Switch', mountPins: '3-pin', factoryLubed: false });
  const incoming = makeSw({ id: 'same-id', name: 'Test Switch', mountPins: '5-pin', factoryLubed: true });
  const merged = mergeScrapedSwitchProfiles(existing, incoming);
  assert.deepEqual(merged.mergedVariants?.mountPins, ['3-pin', '5-pin']);
  assert.deepEqual(merged.mergedVariants?.factoryLubedOptions, [false, true]);

  const reMerged = mergeVariantSpecs(merged.mergedVariants, existing.mergedVariants);
  assert.deepEqual(reMerged?.mountPins, ['3-pin', '5-pin']);
});

test('real default-switches.json snapshot loses zero pin or lube varieties during culling', () => {
  const snap = JSON.parse(fs.readFileSync('public/data/default-switches.json', 'utf8')) as {
    switches: SwitchProfile[];
  };
  const byId = new Map(snap.switches.map((s) => [s.id, s]));
  const result = cullDuplicateSwitches(snap.switches);
  const mergedById = new Map(result.switches.map((s) => [s.id, s]));

  for (const cluster of result.clusters) {
    const merged = mergedById.get(cluster.winnerId)!;
    assert.ok(!/\(\s*[35]\s*-?\s*pin\s*\)/i.test(merged.name), `Pin suffix remained in winner name: ${merged.name}`);
    const expectedPins = new Set<string>([byId.get(cluster.winnerId)!.mountPins]);
    const expectedLube = new Set<boolean>([Boolean(byId.get(cluster.winnerId)!.factoryLubed)]);
    for (const d of cluster.culled) {
      const raw = byId.get(d.rawId)!;
      expectedPins.add(raw.mountPins);
      expectedLube.add(Boolean(raw.factoryLubed));
    }
    if (expectedPins.size > 1) {
      assert.deepEqual(merged.mergedVariants?.mountPins, ['3-pin', '5-pin'], `Lost pin variety on ${merged.name}`);
    }
    if (expectedLube.size > 1) {
      assert.deepEqual(merged.mergedVariants?.factoryLubedOptions, [false, true], `Lost lube variety on ${merged.name}`);
    }
  }
});
