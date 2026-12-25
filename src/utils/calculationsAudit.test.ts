import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePcmDetailed } from '../audio/pcmSignalMath';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import { INITIAL_SWITCHES } from '../data/switches';
import { deriveEffectiveTelemetry } from './acousticTelemetry';
import { computeModdedRatingsVector } from './modRatings';
import { computeMechanicalCalculus } from './mechanicalMath';
import { computeQuizMatches } from './quizMatchScoring';
import { estimateSpectrumCurve } from './spectrumEstimate';
import { cullDuplicateSwitches } from './switchDeduplicator';
import { computeCatalogPercentiles } from './switchPercentiles';
import { buildAutonomousDescription, estimateSwitchDba } from './switchProfiler';
import { estimateSwitchLoudness } from './switchSummary';

test('linear switches with +12g terminal stop do not falsely report progressive rate', () => {
  const red = INITIAL_SWITCHES.find((s) => s.type === 'linear')!;
  const calc = computeMechanicalCalculus(red);
  assert.ok(calc.springRateGfPerMm < 12, `expected k < 12 for linear switch, got ${calc.springRateGfPerMm}`);
  assert.equal(calc.tactileDropGf, 0);

  const swapped = computeMechanicalCalculus(red, 80);
  assert.ok(swapped.springRateGfPerMm > calc.springRateGfPerMm);
});

test('DSP spectrum & telemetry honor brass/PC plates, SA/ABS caps, and preserve bypassed empirical telemetry', () => {
  const sw = INITIAL_SWITCHES[0];
  const brassSpectrum = estimateSpectrumCurve(sw, { ...DEFAULT_MOD_RACK, plateMaterial: 'brass', bypassed: false });
  const ppSpectrum = estimateSpectrumCurve(sw, { ...DEFAULT_MOD_RACK, plateMaterial: 'pp', bypassed: false });
  assert.ok(ppSpectrum[1] > brassSpectrum[1], 'PP plate should boost low end vs brass');
  assert.ok(brassSpectrum[9] > ppSpectrum[9], 'Brass plate should boost 3.6kHz brightness vs PP');

  const saVec = computeModdedRatingsVector(sw, { ...DEFAULT_MOD_RACK, keycapProfile: 'abs-sa', plateMaterial: 'pp' });
  const brassVec = computeModdedRatingsVector(sw, { ...DEFAULT_MOD_RACK, keycapProfile: 'abs-cherry', plateMaterial: 'brass' });
  assert.ok(saVec[0] > brassVec[0], 'SA+PP warmth should exceed ABS Cherry+Brass');
  assert.ok(brassVec[1] > saVec[1], 'ABS Cherry+Brass crispness should exceed SA+PP');

  const empSw = {
    ...sw,
    acousticTelemetry: {
      sourceKind: 'measured-wav' as const,
      sampleRateHz: 48000,
      spectralCentroidHz: 512,
      spectralRolloffHz: 1950,
      spectralFlatness: 0.19,
      zeroCrossingRateHz: 610,
      crestFactorDb: 14.2,
      attackTimeMs: 1.0,
      decay60Ms: 68,
      harmonicToNoiseDb: 18.4,
      bandEnergyPct: { subBass: 33, body: 41, presence: 18, air: 8 },
      harmonicPeaksHz: [165, 520, 1400],
      fftBins32: new Array(32).fill(50),
      waveformEnvelope: new Array(24).fill(40),
    },
  };
  const bypassedTel = deriveEffectiveTelemetry(empSw, { ...DEFAULT_MOD_RACK, bypassed: true });
  assert.deepEqual(bypassedTel.bandEnergyPct, empSw.acousticTelemetry.bandEnergyPct);
  assert.equal(bypassedTel.sourceKind, 'measured-wav');
});

test('analyzePcmDetailed separates clean thock pulse from decaying spring ping', () => {
  const sr = 48000;
  const len = Math.round(sr * 0.12);
  const thockSamples = new Float32Array(len);
  const pingSamples = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const bodyEnv = t >= 0.01 ? Math.exp(-(t - 0.01) / 0.014) : 0;
    thockSamples[i] = Math.sin(2 * Math.PI * 165 * t) * bodyEnv * 0.9;
    const tailEnv = t >= 0.01 ? Math.exp(-(t - 0.01) / 0.045) : 0;
    pingSamples[i] = thockSamples[i] + Math.sin(2 * Math.PI * 2600 * t) * tailEnv * 0.42;
  }
  const cleanRes = analyzePcmDetailed(thockSamples, sr, 'linear');
  const pingRes = analyzePcmDetailed(pingSamples, sr, 'linear');
  assert.ok(cleanRes && pingRes);
  assert.ok(cleanRes.signature.thockBias > 0.7);
  assert.ok(pingRes.signature.pingFactor > cleanRes.signature.pingFactor + 0.05);
});

test('loudness aligns with estDba, percentiles break ties via mid-rank, and deduper inherits polymers & CSV', () => {
  const ordered = [...INITIAL_SWITCHES].sort((a, b) => estimateSwitchDba(a) - estimateSwitchDba(b));
  for (let i = 1; i < ordered.length; i++) {
    assert.ok(estimateSwitchLoudness(ordered[i]) >= estimateSwitchLoudness(ordered[i - 1]));
  }

  const tiedCatalog = Array.from({ length: 6 }, (_, i) => ({
    ...INITIAL_SWITCHES[0],
    id: `tie-${i}`,
    ratings: { ...INITIAL_SWITCHES[0].ratings!, smoothness: 80 },
  }));
  const pct = computeCatalogPercentiles(tiedCatalog[0], tiedCatalog);
  assert.equal(pct.smoothnessTopPct, 50);

  const loser = {
    ...INITIAL_SWITCHES[0],
    id: 'kailh-box-jade-switchdb',
    name: 'Kailh Box Jade',
    stemMaterial: 'POM',
    topHousing: 'Polycarbonate',
    bottomHousing: 'PA66 Nylon',
    sourceOrigin: 'scraped-switchdb' as const,
  };
  const winner = {
    ...INITIAL_SWITCHES[0],
    id: 'kailh-box-jade',
    name: 'Kailh Box Jade',
    stemMaterial: 'POM',
    topHousing: 'Polycarbonate',
    bottomHousing: 'Standard Nylon',
    sourceOrigin: 'scraped-theremingoat' as const,
    communityScore: 78,
  };
  const deduped = cullDuplicateSwitches([winner, loser]);
  assert.equal(deduped.switches.length, 1);
  assert.equal(deduped.switches[0].bottomHousing, 'PA66 Nylon');

  const desc = buildAutonomousDescription({ ...INITIAL_SWITCHES[0], type: 'linear', soundProfile: 'crisp', name: 'Test Bright Linear' });
  assert.ok(!/click-bar/i.test(desc));

  const matches = computeQuizMatches(INITIAL_SWITCHES, {
    soundGoal: 'clack', feelType: 'linear', weightClass: 'medium', travelStyle: 'standard',
    sessionUse: 'mixed-work', materialPref: 'long-pole', boardContext: 'rigid-top',
    environment: 'studio', modPreference: 'mod-friendly', budgetStance: 'balanced',
  });
  assert.equal(matches[0].suggestedModName, 'GMK O-Ring Alu Clack');
});

test('dry/wet mix sums <= 100%, curated curve provenance ignores stale csv refs, Same Source checks audioUrl, and legacy copy sanitizes', async () => {
  const { computeDspFilterTargets } = await import('../audio/dspCoefficients');
  const { classifyForceCurveProvenance } = await import('./provenance');
  const { resolveSameSourceHierarchy } = await import('./compareSourceHierarchy');
  const { resolveCompareSlots } = await import('./compareSlots');
  const { getSwitchQuickSummary } = await import('./switchSummary');

  for (const caseFoam of [0, 50, 100]) {
    const active = computeDspFilterTargets({ ...DEFAULT_MOD_RACK, bypassed: false, caseFoam, mountStyle: 'tray' });
    assert.ok(active.dryGain + active.wetGain <= 1.001, `expected dry+wet <= 1.0, got ${active.dryGain + active.wetGain}`);
    assert.ok(active.wetGain <= 0.45);
  }
  const bypassed = computeDspFilterTargets({ ...DEFAULT_MOD_RACK, bypassed: true });
  assert.equal(bypassed.dryGain, 1.0);
  assert.equal(bypassed.wetGain, 0);

  const curatedWithStaleMeta = {
    ...INITIAL_SWITCHES[0],
    scrapedMetadata: { sourceRepos: [], csvSourceFormat: 'csv-measured' as const, csvPointCount: 19 },
  };
  assert.equal(classifyForceCurveProvenance(curatedWithStaleMeta).kind, 'modeled');

  const wavSw = {
    ...INITIAL_SWITCHES[1],
    id: 'wav-sw',
    sourceOrigin: 'scraped-mechvibes' as const,
    providers: [
      { ...INITIAL_SWITCHES[1].providers[1], providerId: 'mechvibes-pack', audioUrl: 'https://cdn.jsdelivr.net/gh/hainguyents13/mechvibes@main/a.wav' },
      INITIAL_SWITCHES[1].providers[3],
    ],
  };
  const specOnlySw = {
    ...INITIAL_SWITCHES[0],
    id: 'spec-sw',
    providers: [
      { ...INITIAL_SWITCHES[0].providers[1], providerId: 'mechvibes-pack', audioUrl: undefined },
      INITIAL_SWITCHES[0].providers[3],
    ],
  };
  assert.equal(resolveSameSourceHierarchy([wavSw, specOnlySw]).mode, 'dsp-fallback');
  const resolved = resolveCompareSlots(
    [
      { uid: 'a', switchId: wavSw.id, providerId: 'mechvibes-pack', modsOverride: null },
      { uid: 'b', switchId: specOnlySw.id, providerId: 'mechvibes-pack', modsOverride: null },
    ],
    [wavSw, specOnlySw],
    DEFAULT_MOD_RACK,
    false,
    false
  );
  assert.equal(resolved.slots[1].isSameSourceAsA, false);

  const staleSummary = getSwitchQuickSummary({
    ...INITIAL_SWITCHES[0],
    id: 'stale-copy-test',
    description: 'Balanced tactile. Benchmark index 71/100. Measured 18ms decay from live audio.',
  });
  assert.ok(!/benchmark index/i.test(staleSummary.shortDesc));
  assert.ok(!/measured 18ms/i.test(staleSummary.shortDesc));
});

test('compare slot copy deduplicates boilerplate, caps at 18 words, and preserves notes/materials/caveats for detail view', async () => {
  const { buildCompareSlotCopy } = await import('./compareSlotCopy');
  const { deriveSwitchIntelligence } = await import('./switchIntelligence');
  const { getSwitchQuickSummary } = await import('./switchSummary');

  const templated = {
    ...INITIAL_SWITCHES[1],
    id: 'tpl-1',
    name: 'Test Aqua Linear',
    type: 'linear' as const,
    soundProfile: 'clack' as const,
    stemMaterial: 'PC',
    topHousing: 'PC',
    bottomHousing: 'PC',
    factoryLubed: false,
    communityScore: 81,
    description:
      'Balanced mid-weight linear (50g/62g) with focused 272 Hz mid-high clack, 4.0mm full travel, and clean stock glide in a PC / All-PC build. Raw community score 81/100 (uncalibrated).',
  };
  const copy = buildCompareSlotCopy(templated, getSwitchQuickSummary(templated), deriveSwitchIntelligence(templated), {
    catalogLabel: 'ThereminGoat CSV',
    modsActive: true,
  });
  assert.ok(copy.cardLine.split(/\s+/).length <= 15, `cardLine too long: ${copy.cardLine}`);
  assert.ok(!/clean stock glide/i.test(copy.cardLine));
  assert.ok(!/raw community score|uncalibrated|benchmark index/i.test(copy.cardLine));
  assert.ok(!/best for:/i.test(copy.cardLine));
  assert.ok(!/\(\d+g\/\d+g\)|\b\d+\.\d+mm\b/i.test(copy.cardLine));
  assert.ok(/81\/100/.test(copy.caveats.join(' ')));
  assert.ok(/PC/.test(copy.fullMaterials));
  assert.ok(!/raw community score|\bHz\b|\(\d+g\/\d+g\)/i.test(copy.fullNotes));
  assert.ok(/Raw community score 81\/100/i.test(copy.tooltipText));
  assert.ok(/Catalog: ThereminGoat CSV/.test(copy.tooltipText));
  assert.ok(/Mod Sim:/.test(copy.tooltipText));

  const unspecSilent = {
    ...INITIAL_SWITCHES[0],
    id: 'silent-unspec',
    name: 'Test Silent',
    type: 'silent' as const,
    soundProfile: 'muted' as const,
    stemMaterial: 'Unspecified',
    topHousing: 'Unspecified',
    bottomHousing: 'Unspecified',
    factoryLubed: false,
    description:
      'Nimble light-weight dampened silent (45g/55g) with quiet 137 Hz muted thud, 3.7mm full travel, and clean stock glide in a Unspecified / All-Unspecified build.',
  };
  const silentCopy = buildCompareSlotCopy(unspecSilent, getSwitchQuickSummary(unspecSilent), deriveSwitchIntelligence(unspecSilent));
  assert.ok(!/unspecified/i.test(silentCopy.cardLine), `unexpected Unspecified in ${silentCopy.cardLine}`);
  assert.ok(!/clean stock glide/i.test(silentCopy.cardLine));
  assert.ok(silentCopy.cardLine.split(/\s+/).length <= 15);

  const curated = {
    ...INITIAL_SWITCHES[0],
    id: 'curated-long',
    description: 'Deep, muted nylon-ink bottom-out with smooth factory lube and minimal top-out chatter. Raw community score 78/100 (uncalibrated).',
    communityScore: 78,
  };
  const curatedCopy = buildCompareSlotCopy(curated, getSwitchQuickSummary(curated), deriveSwitchIntelligence(curated));
  assert.ok(/nylon-ink bottom-out/i.test(curatedCopy.cardLine));
  assert.ok(!/raw community score|uncalibrated/i.test(curatedCopy.cardLine));
  assert.ok(curatedCopy.cardLine.split(/\s+/).length <= 15);
});
