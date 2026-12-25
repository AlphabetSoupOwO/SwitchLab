import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEFAULT_MOD_RACK } from '../data/switches';
import { DEFAULT_REPO_FILTERS } from '../types/filter';
import type { AcousticTelemetry, CompareState, SwitchProfile } from '../types/switch';
import { normalizeCompareSlots, resolveCompareSlots } from './compareSlots';
import { alignSlotsToSameSource } from './compareSourceHierarchy';
import { cullDuplicateSwitches } from './switchDeduplicator';
import { computeFacetCounts, filterAndSortSwitchesAdvanced } from './switchFiltering';
import {
  excludeQuarantinedSwitches,
  formatQuarantineReasonBreakdown,
  getQuarantinedAuditEntries,
  getQuarantineInfo,
  isQuarantinedSwitch,
  partitionQuarantinedSwitches,
  resolveRepositoryPool,
  sortActiveBeforeQuarantined,
  summarizeQuarantineReasons,
} from './switchQuarantine';

const rawDefault = JSON.parse(fs.readFileSync('public/data/default-switches.json', 'utf8')).switches as SwitchProfile[];
const deduped = cullDuplicateSwitches(rawDefault).switches;

function makeTelemetry(overrides: Partial<AcousticTelemetry> = {}): AcousticTelemetry {
  return {
    sourceKind: 'measured-wav',
    sampleRateHz: 44100,
    spectralCentroidHz: 1800,
    spectralRolloffHz: 4200,
    spectralFlatness: 0.38,
    zeroCrossingRateHz: 900,
    crestFactorDb: 18.5,
    attackTimeMs: 0.3,
    decay60Ms: 35,
    harmonicToNoiseDb: 14.5,
    bandEnergyPct: { subBass: 18, body: 46, presence: 28, air: 8 },
    harmonicPeaksHz: [180, 920, 2100],
    fftBins32: [40, 50, 60],
    waveformEnvelope: [100, 50, 20],
    ...overrides,
  };
}

function makeSwitch(overrides: Partial<SwitchProfile>): SwitchProfile {
  return {
    id: overrides.id ?? 'test-sw',
    name: overrides.name ?? 'Test Switch',
    brand: overrides.brand ?? 'TestBrand',
    type: overrides.type ?? 'linear',
    actuationForce: 45,
    bottomOutForce: 60,
    preTravel: 2.0,
    totalTravel: 4.0,
    stemMaterial: 'POM',
    topHousing: 'Polycarbonate',
    bottomHousing: 'Nylon',
    springSpec: '16mm',
    factoryLubed: false,
    mountPins: '5-pin',
    soundProfile: 'thock',
    description: 'Test',
    colors: { stem: '#111', topHousing: '#222', bottomHousing: '#333', housingOpacity: 1 },
    forceCurve: [],
    acousticSignature: {
      fundamentalHz: 200,
      clickHz: 0,
      bottomOutHz: 1100,
      topOutHz: 1600,
      decayMs: 90,
      scratchFactor: 0.1,
      pingFactor: 0.1,
      clickPresence: 0,
      thockBias: 0.7,
    },
    providers: [{ providerId: 'switchlab-dsp', providerName: 'DSP', micSetup: '', boardContext: '', sourceUrl: '', scrapedAt: '' }],
    sourceOrigin: 'scraped-theremingoat',
    ...overrides,
  };
}

test('missing evidence, unverified tags, and normal bright recordings are NOT quarantined', () => {
  const dspOnly = makeSwitch({ id: 'dsp-only', scrapedMetadata: { sourceRepos: [], csvSourceFormat: 'parametric-model' } });
  const unverified = makeSwitch({
    id: 'unverified-tag',
    providers: [
      { providerId: 'mechvibes-pack', providerName: 'Mechvibes', micSetup: '', boardContext: '', audioUrl: 'https://cdn.jsdelivr.net/gh/example/pack/key.wav', sourceUrl: '', scrapedAt: '', isVerifiedLive: false },
    ],
  });
  const brightClicky = makeSwitch({
    id: 'bright-typewriter',
    type: 'clicky',
    audioAnalyzed: true,
    acousticTelemetry: makeTelemetry({ spectralFlatness: 0.678, harmonicToNoiseDb: 7.7, crestFactorDb: 11.7 }),
  });

  assert.equal(isQuarantinedSwitch(dspOnly, [dspOnly]), false);
  assert.equal(isQuarantinedSwitch(unverified, [unverified]), false);
  assert.equal(isQuarantinedSwitch(brightClicky, [brightClicky]), false);
});

test('dealbreakers and severe cross-signal anomalies quarantine with accurate reason and score', () => {
  const cases: Array<[SwitchProfile, string]> = [
    [makeSwitch({ id: 'q-src', sourceQuarantine: 'Upstream pack corrupted' }), 'source-quarantine'],
    [makeSwitch({ id: 'q-corrupt-nan', acousticTelemetry: makeTelemetry({ spectralCentroidHz: Number.NaN }) }), 'corrupt-audio'],
    [makeSwitch({ id: 'q-unplayable', providers: [{ providerId: 'bad', providerName: 'Bad', micSetup: '', boardContext: '', audioUrl: 'not-a-valid-url', sourceUrl: '', scrapedAt: '' }] }), 'unplayable-audio'],
    [makeSwitch({ id: 'q-dead-peak', audioHealth: { peakAmp: 0.001 } }), 'dead-audio'],
    [makeSwitch({ id: 'q-clip-ratio', audioHealth: { clipRatio: 0.08 } }), 'severe-clipping'],
    [makeSwitch({ id: 'q-hiss-spec', acousticTelemetry: makeTelemetry({ spectralFlatness: 0.92, harmonicToNoiseDb: 2.1 }) }), 'severe-hiss'],
    [makeSwitch({ id: 'q-sig-err', audioHealth: { error: 'Decoder threw EOF' } }), 'signal-failure'],
    [makeSwitch({ id: 'q-inv', actuationForce: 55, bottomOutForce: 40 }), 'inverted-force-travel'],
    [makeSwitch({ id: 'q-spike', type: 'linear', actuationForce: 35, bottomOutForce: 125 }), 'extreme-force-ratio'],
    [makeSwitch({ id: 'q-rolloff', acousticTelemetry: makeTelemetry({ spectralCentroidHz: 4000, spectralRolloffHz: 1500, decay60Ms: 650 }) }), 'multi-signal-anomaly'],
  ];

  const pool = cases.map(([sw]) => sw);
  for (const [sw, expectedReason] of cases) {
    const info = getQuarantineInfo(sw, pool);
    assert.ok(info, `expected ${sw.id} to be quarantined`);
    assert.equal(info.reason, expectedReason);
    assert.ok(info.anomalyScore > 0);
  }

  const summary = summarizeQuarantineReasons(pool);
  assert.equal(summary.totalQuarantined, cases.length);
  assert.ok(summary.topFlagged.length >= 5);
  assert.match(formatQuarantineReasonBreakdown(summary), /inverted-force-travel=1/);
  assert.match(formatQuarantineReasonBreakdown(summary), /extreme-force-ratio=1/);
});

test('real default catalog flags only severe anomalies with zero false positives on normal switches', () => {
  const summary = summarizeQuarantineReasons(deduped);
  assert.equal(summary.totalQuarantined, 3);
  assert.deepEqual(
    summary.topFlagged.map((x) => x.id),
    ['ajazz-green-plum', 'aflion-black-and-orange', 'aeboards-naevy-ec']
  );
  assert.equal(excludeQuarantinedSwitches(deduped).length, deduped.length - 3);
});

test('default Compare Lab slots exclude quarantined switches and explicit load enforces DSP-first', () => {
  const bad = makeSwitch({
    id: 'q-bad',
    name: 'Bad Switch',
    actuationForce: 60,
    bottomOutForce: 40,
    providers: [
      { providerId: 'scraped-src', providerName: 'Scraped', micSetup: '', boardContext: '', audioUrl: 'https://cdn.jsdelivr.net/gh/x/y.wav', sourceUrl: '', scrapedAt: '' },
      { providerId: 'switchlab-dsp', providerName: 'SwitchLab DSP', micSetup: '', boardContext: '', sourceUrl: '', scrapedAt: '' },
    ],
  });
  const goodA = makeSwitch({ id: 'g-1', name: 'Good A' });
  const goodB = makeSwitch({ id: 'g-2', name: 'Good B' });
  const catalog = [bad, goodA, goodB];

  const baseCompare: CompareState = { slotAId: '', slotBId: '', providerAId: '', providerBId: '', lockSameProvider: false };
  const defaults = normalizeCompareSlots(baseCompare, catalog);
  assert.deepEqual(defaults.map((s) => s.switchId), ['g-1', 'g-2']);

  const explicit = resolveCompareSlots(
    [{ uid: 's1', switchId: 'q-bad', providerId: '', modsOverride: null }, { uid: 's2', switchId: 'g-1', providerId: '', modsOverride: null }],
    catalog,
    DEFAULT_MOD_RACK,
    false,
    true
  );
  assert.equal(explicit.slots[0].effectiveProvider?.providerId, 'switchlab-dsp');
});

test('repository browse excludes quarantined, search surfaces them after active, toggle includes all', () => {
  const activeA = makeSwitch({ id: 'a-1', name: 'Alpha Active' });
  const activeB = makeSwitch({ id: 'a-2', name: 'Beta Active' });
  const bad = makeSwitch({ id: 'q-1', name: 'Alpha Bad Clip', audioHealth: { clipRatio: 0.25 } });
  const catalog = [bad, activeA, activeB];

  const { active, quarantined } = partitionQuarantinedSwitches(catalog);
  assert.equal(active.length, 2);
  assert.equal(quarantined.length, 1);

  const browse = resolveRepositoryPool(catalog, false, '');
  assert.equal(browse.browsePool.length, 2);
  assert.equal(browse.queryPool.length, 2);

  const searched = resolveRepositoryPool(catalog, false, 'alpha');
  assert.equal(searched.browsePool.length, 2);
  assert.equal(searched.queryPool.length, 3);
  const searchResults = sortActiveBeforeQuarantined(
    filterAndSortSwitchesAdvanced(searched.queryPool, { ...DEFAULT_REPO_FILTERS, query: 'alpha' }, [])
  );
  assert.deepEqual(searchResults.map((s) => s.id), ['a-1', 'q-1']);

  const toggled = resolveRepositoryPool(catalog, true, '');
  const facets = computeFacetCounts(toggled.queryPool, { ...DEFAULT_REPO_FILTERS, includeQuarantined: true }, []);
  assert.equal(facets.types.linear, 3);
});

test('quarantine audit entries explain why each switch was flagged and Compare Lab overrides Same Source hierarchy with DSP unless rejected', () => {
  const entries = getQuarantinedAuditEntries(deduped);
  assert.equal(entries.length, 3);
  for (const entry of entries) {
    assert.ok(entry.reasonLabel.length > 0);
    assert.ok(entry.info.detail.length > 0);
    assert.ok(entry.info.anomalyScore >= 50);
    const feats = entry.info.signals.map((s) => s.feature);
    assert.equal(feats.length, new Set(feats).size, `duplicate features on ${entry.sw.id}`);
    assert.equal(feats.includes('force-ratio') && feats.includes('forceRatio'), false);
    const signalSum = entry.info.signals.reduce((sum, s) => sum + s.points, 0);
    assert.equal(signalSum, entry.info.rawAnomalyScore);
    assert.equal(entry.info.anomalyScore, Math.min(100, entry.info.rawAnomalyScore));
  }

  // Clamped raw score > 100 when multiple hard contradictions fire.
  const doubleBad = makeSwitch({ id: 'q-clamp', actuationForce: 60, bottomOutForce: 40, preTravel: 4.5, totalTravel: 3.5 });
  const clampedInfo = getQuarantineInfo(doubleBad, [doubleBad]);
  assert.ok(clampedInfo);
  assert.equal(clampedInfo.rawAnomalyScore, 150);
  assert.equal(clampedInfo.anomalyScore, 100);

  const sharedProv = {
    providerId: 'theremingoat-csv',
    providerName: 'ThereminGoat CSV',
    micSetup: '',
    boardContext: '',
    audioUrl: 'https://cdn.jsdelivr.net/gh/x/y.wav',
    sourceUrl: '',
    scrapedAt: '',
  };
  const dspProv = { providerId: 'switchlab-dsp', providerName: 'SwitchLab Physical DSP', micSetup: '', boardContext: '', sourceUrl: '', scrapedAt: '' };
  const quarantined = makeSwitch({
    id: 'q-shared',
    name: 'Quarantined Shared',
    actuationForce: 60,
    bottomOutForce: 40,
    providers: [sharedProv, dspProv],
  });
  const active = makeSwitch({
    id: 'a-shared',
    name: 'Active Shared',
    providers: [sharedProv, dspProv],
  });
  const pool = [active, quarantined];
  const baseSlots = [
    { uid: 's1', switchId: 'a-shared', providerId: 'theremingoat-csv', modsOverride: null },
    { uid: 's2', switchId: 'q-shared', providerId: '', modsOverride: null },
  ];

  // Default Same Source (rejectDspFallback=false): overrides common scraped source -> DSP first on all slots.
  const overridden = resolveCompareSlots(baseSlots, pool, DEFAULT_MOD_RACK, true, true, false);
  assert.equal(overridden.sourcePlan?.mode, 'dsp-fallback');
  if (overridden.sourcePlan?.mode === 'dsp-fallback') {
    assert.equal(overridden.sourcePlan.reason, 'quarantined-override');
  }
  assert.deepEqual(overridden.slots.map((s) => s.effectiveProvider?.providerId), ['switchlab-dsp', 'switchlab-dsp']);

  const alignedDsp = alignSlotsToSameSource(
    { slotAId: '', slotBId: '', providerAId: '', providerBId: '', lockSameProvider: true, rejectDspFallback: false },
    baseSlots,
    pool
  );
  assert.deepEqual(alignedDsp.map((s) => s.providerId), ['switchlab-dsp', 'switchlab-dsp']);

  // Rejected DSP for Same Source toggle: falls back to typical common-scraped hierarchy.
  const alignedScraped = alignSlotsToSameSource(
    { slotAId: '', slotBId: '', providerAId: '', providerBId: '', lockSameProvider: true, rejectDspFallback: true },
    baseSlots,
    pool
  );
  assert.deepEqual(alignedScraped.map((s) => s.providerId), ['theremingoat-csv', 'theremingoat-csv']);

  const rejected = resolveCompareSlots(alignedScraped, pool, DEFAULT_MOD_RACK, true, true, true);
  assert.equal(rejected.sourcePlan?.mode, 'common-scraped');
  assert.deepEqual(rejected.slots.map((s) => s.effectiveProvider?.providerId), ['theremingoat-csv', 'theremingoat-csv']);
});
