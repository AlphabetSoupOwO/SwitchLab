import { DEFAULT_MOD_RACK } from '../data/modPresets';
import { PLAYGROUND_MOD_TASTERS } from '../data/surpriseModPool';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { deriveEffectiveTelemetry } from './acousticTelemetry';
import { computeMechanicalCalculus } from './mechanicalMath';
import type { NerdCompareSubject } from './nerdTriviaMetrics';
import { estimateSpectrumCurve } from './spectrumEstimate';
import { computeDerivedRatings } from './switchProfiler';
import { shuffleArray } from './triviaShared';
import type { ForceCurveOverlay } from '../components/ForceCurveChart';

export interface NerdSpectrumSeries {
  label: string;
  color: string;
  bins: number[];
}

export interface NerdRadarSeries {
  label: string;
  color: string;
  values: number[];
}

export interface NerdBandBar {
  label: string;
  color: string;
  subBass: number;
  body: number;
  presence: number;
  air: number;
}

export interface NerdTriviaQuestion {
  id: string;
  category: string;
  prompt: string;
  formula?: string;
  subjects: NerdCompareSubject[];
  forceOverlays?: ForceCurveOverlay[];
  spectrumOverlays?: NerdSpectrumSeries[];
  radarOverlays?: NerdRadarSeries[];
  bandBars?: NerdBandBar[];
  primaryAudioSwitch: SwitchProfile;
  hintText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  tier: 1 | 2 | 3 | 4;
}

const COLORS = ['#F59E0B', '#06B6D4', '#E11D48', '#10B981'];

export function toRadarVec(sw: SwitchProfile, mods: ModRackState = DEFAULT_MOD_RACK): number[] {
  const r = sw.ratings ?? computeDerivedRatings(sw);
  const mech = computeMechanicalCalculus(sw, !mods.bypassed ? mods.springSwapWeight : null);
  const peShift = !mods.bypassed ? Math.round((mods.peFoam - 50) * 0.08 + mods.tapeMod * 1.4) : 0;
  const lubeShift = !mods.bypassed ? Math.round(mods.lube205g0 * 0.12) : 0;
  return [
    Math.min(100, Math.max(10, r.warmth + peShift)),
    r.crispness,
    Math.min(100, Math.max(10, r.smoothness + lubeShift)),
    r.control,
    Math.min(100, Math.max(15, Math.round((mech.springRateGfPerMm / 14) * 100))),
    Math.min(100, Math.max(15, Math.round((sw.acousticSignature.decayMs / 75) * 100))),
  ];
}

export function buildBrandShowdownQuestion(
  switches: SwitchProfile[],
  tier: 1 | 2 | 3 | 4,
  roundIndex: number
): NerdTriviaQuestion | null {
  const byBrand = new Map<string, SwitchProfile[]>();
  switches.forEach((sw) => {
    const arr = byBrand.get(sw.brand) || [];
    arr.push(sw);
    byBrand.set(sw.brand, arr);
  });
  const eligible = Array.from(byBrand.entries()).filter(([, list]) => list.length >= 2);
  if (eligible.length < 2) return null;

  const picked = shuffleArray(eligible).slice(0, tier >= 3 ? 3 : 2);
  const summaries = picked.map(([brand, list], idx) => {
    const avgFund = Math.round(list.reduce((s, x) => s + x.acousticSignature.fundamentalHz, 0) / list.length);
    const avgRate = Number((list.reduce((s, x) => s + computeMechanicalCalculus(x).springRateGfPerMm, 0) / list.length).toFixed(2));
    const tels = list.map((x) => deriveEffectiveTelemetry(x, DEFAULT_MOD_RACK));
    const avgCentroid = Math.round(tels.reduce((s, t) => s + t.spectralCentroidHz, 0) / tels.length);
    const avgSub = Math.round(tels.reduce((s, t) => s + t.bandEnergyPct.subBass, 0) / tels.length);
    const avgBody = Math.round(tels.reduce((s, t) => s + t.bandEnergyPct.body, 0) / tels.length);
    const avgPres = Math.round(tels.reduce((s, t) => s + t.bandEnergyPct.presence, 0) / tels.length);
    const avgAir = Math.max(0, 100 - avgSub - avgBody - avgPres);
    const avgVec = [0, 1, 2, 3, 4, 5].map((axis) => Math.round(list.reduce((s, x) => s + toRadarVec(x)[axis], 0) / list.length));
    return { brand, list, idx, avgFund, avgCentroid, avgRate, avgSub, avgBody, avgPres, avgAir, avgVec };
  });

  const metricMode = roundIndex % 2 === 0 ? 'deepest-fund' : 'steepest-rate';
  const sorted = [...summaries].sort((a, b) =>
    metricMode === 'deepest-fund' ? a.avgFund - b.avgFund : b.avgRate - a.avgRate
  );
  // Require clean separation so brand averages never create near-tie ambiguity.
  if (metricMode === 'deepest-fund' && sorted[1].avgFund - sorted[0].avgFund < 10) return null;
  if (metricMode === 'steepest-rate' && sorted[0].avgRate - sorted[1].avgRate < 0.5) return null;

  return {
    id: `nerd-brand-${roundIndex}-${sorted[0].brand}`,
    category: 'Catalog Brand Telemetry',
    prompt:
      metricMode === 'deepest-fund'
        ? `Compare these ${summaries.length} manufacturers' catalog averages. Which brand averages the LOWEST f₀ fundamental (Hz) — distinct from spectral centroid?`
        : `Compare these ${summaries.length} manufacturers' average force-travel mechanics. Which brand averages the STEEPEST spring rate k (gf/mm)?`,
    formula:
      metricMode === 'deepest-fund'
        ? 'Minimize μ(f₀) across each brand’s samples · do not confuse f₀ (fundamental) with spectral centroid'
        : 'Maximize μ(k) where k = linear-tail slope in gf/mm across each brand’s samples',
    subjects: summaries.map((b) => ({
      slotLabel: b.brand,
      sw: b.list[0],
      color: COLORS[b.idx],
      metrics: [
        { label: 'Catalog Samples', value: `${b.list.length} switches` },
        { label: 'Avg f₀ Fundamental', value: `${b.avgFund} Hz` },
        { label: 'Avg Spectral Centroid', value: `${b.avgCentroid} Hz` },
        { label: 'Avg Spring Rate k', value: `${b.avgRate.toFixed(2)} gf/mm` },
      ],
    })),
    radarOverlays: summaries.map((b) => ({ label: b.brand, color: COLORS[b.idx], values: b.avgVec })),
    bandBars: summaries.map((b) => ({ label: b.brand, color: COLORS[b.idx], subBass: b.avgSub, body: b.avgBody, presence: b.avgPres, air: b.avgAir })),
    primaryAudioSwitch: sorted[0].list[0],
    hintText:
      metricMode === 'deepest-fund'
        ? `Compare the Avg f₀ Fundamental rows directly (${sorted[0].brand}: ${sorted[0].avgFund} Hz vs ${sorted[1].brand}: ${sorted[1].avgFund} Hz).`
        : `Compare the Avg Spring Rate k rows directly (${sorted[0].brand}: ${sorted[0].avgRate.toFixed(2)} gf/mm vs ${sorted[1].brand}: ${sorted[1].avgRate.toFixed(2)} gf/mm).`,
    options: summaries.map((b) => b.brand),
    correctAnswer: sorted[0].brand,
    explanation:
      metricMode === 'deepest-fund'
        ? `${sorted[0].brand} averages ${sorted[0].avgFund} Hz f₀ fundamental across ${sorted[0].list.length} catalog switches (vs ${sorted[1].brand} at ${sorted[1].avgFund} Hz — margin ${sorted[1].avgFund - sorted[0].avgFund} Hz).`
        : `${sorted[0].brand} averages ${sorted[0].avgRate.toFixed(2)} gf/mm spring rate (vs ${sorted[1].brand} at ${sorted[1].avgRate.toFixed(2)} gf/mm — margin ${(sorted[0].avgRate - sorted[1].avgRate).toFixed(2)} gf/mm).`,
    tier,
  };
}

export function buildEnvironmentModQuestion(
  pool: SwitchProfile[],
  anchor: SwitchProfile,
  tier: 1 | 2 | 3 | 4,
  roundIndex: number
): NerdTriviaQuestion | null {
  const candidates = shuffleArray(PLAYGROUND_MOD_TASTERS).slice(0, tier >= 3 ? 4 : 3);
  const forSilentEnv = Math.random() > 0.45;
  const evals = candidates.map((m, i) => {
    const tel = deriveEffectiveTelemetry(anchor, m.mods);
    const highLeak = tel.bandEnergyPct.presence + tel.bandEnergyPct.air;
    const brassPen = m.mods.plateMaterial === 'brass' ? 6 : 0;
    const quietScore = Number((tel.crestFactorDb + highLeak * 0.45 + brassPen).toFixed(2));
    const thockScore = Number((tel.bandEnergyPct.subBass * 2.2 - tel.spectralCentroidHz * 0.015).toFixed(2));
    return { m, i, tel, highLeak, brassPen, quietScore, thockScore };
  });

  const sorted = [...evals].sort((a, b) => (forSilentEnv ? a.quietScore - b.quietScore : b.thockScore - a.thockScore));
  const margin = Math.abs(
    forSilentEnv ? sorted[1].quietScore - sorted[0].quietScore : sorted[0].thockScore - sorted[1].thockScore
  );
  if (margin < 1.5) return null;
  const winner = sorted[0];

  return {
    id: `nerd-env-${roundIndex}-${anchor.id}`,
    category: 'Environment Acoustic Score',
    prompt: forSilentEnv
      ? `Evaluate the office-quietness index below on ${anchor.name}. Which mod build achieves the LOWEST Quiet Index score?`
      : `Evaluate the sub-bass thock index below on ${anchor.name}. Which mod build achieves the HIGHEST Thock Index score?`,
    formula: forSilentEnv
      ? 'Quiet Index = Crest(dB) + 0.45 × (Pres% + Air%) + (6 if Brass plate else 0)  [lower wins]'
      : 'Thock Index = 2.2 × SubBass% − 0.015 × Centroid(Hz)  [higher wins]',
    subjects: evals.map((e) => ({
      slotLabel: e.m.name,
      sw: anchor,
      color: COLORS[e.i],
      metrics: [
        { label: 'Plate / Mount / Cap', value: `${e.m.mods.plateMaterial} · ${e.m.mods.mountStyle} · ${e.m.mods.keycapProfile}` },
        { label: 'Sub-Bass % / Pres+Air %', value: `${e.tel.bandEnergyPct.subBass}% / ${e.highLeak}%` },
        { label: 'Spectral Centroid', value: `${e.tel.spectralCentroidHz} Hz` },
        { label: 'Crest Factor', value: `${e.tel.crestFactorDb} dB` },
      ],
    })),
    spectrumOverlays: evals.map((e) => ({ label: e.m.name, color: COLORS[e.i], bins: estimateSpectrumCurve(anchor, e.m.mods) })),
    bandBars: evals.map((e) => ({ label: e.m.name, color: COLORS[e.i], ...e.tel.bandEnergyPct })),
    primaryAudioSwitch: pool.find((s) => s.type === (forSilentEnv ? 'silent' : 'linear')) || anchor,
    hintText: forSilentEnv
      ? `Plug Crest, Pres+Air %, and any +6 brass penalty into the formula: ${winner.m.name} yields ${winner.quietScore} vs runner-up ${sorted[1].quietScore}.`
      : `Plug Sub-Bass % and Spectral Centroid into the formula: ${winner.m.name} yields ${winner.thockScore} vs runner-up ${sorted[1].thockScore}.`,
    options: evals.map((e) => e.m.name),
    correctAnswer: winner.m.name,
    explanation: forSilentEnv
      ? `${winner.m.name} scores ${winner.quietScore} (${winner.tel.crestFactorDb} + 0.45×${winner.highLeak} + ${winner.brassPen}) vs ${sorted[1].m.name} at ${sorted[1].quietScore}.`
      : `${winner.m.name} scores ${winner.thockScore} (2.2×${winner.tel.bandEnergyPct.subBass} − 0.015×${winner.tel.spectralCentroidHz}) vs ${sorted[1].m.name} at ${sorted[1].thockScore}.`,
    tier,
  };
}

export function buildVisualSpectrumAttribution(
  pool: SwitchProfile[],
  anchor: SwitchProfile,
  tier: 1 | 2 | 3 | 4,
  roundIndex: number
): NerdTriviaQuestion | null {
  const count = tier >= 3 ? 3 : 2;
  const minSep = tier >= 3 ? 35 : 70;
  const eligible = pool.filter(
    (s) => s.id !== anchor.id && Math.abs(s.acousticSignature.fundamentalHz - anchor.acousticSignature.fundamentalHz) >= minSep
  );
  if (eligible.length < count - 1) return null;
  const peers = shuffleArray(eligible).slice(0, count - 1);
  const group = shuffleArray([anchor, ...peers]);
  const labels = ['Spectrum A', 'Spectrum B', 'Spectrum C'];
  const targetIdx = group.findIndex((s) => s.id === anchor.id);

  return {
    id: `nerd-spec-match-${roundIndex}-${anchor.id}`,
    category: 'Visual Spectrum Attribution',
    prompt: `Inspect the anonymized 80 Hz–7.5 kHz curves below. Which plotted spectrum belongs to ${anchor.name} (${anchor.type} · ${anchor.soundProfile})?`,
    formula: 'Match the dominant low peak to f₀ Fundamental (Hz) and upper tilt to Spectral Centroid (Hz) / Click %',
    subjects: group.map((sw, i) => {
      const tel = deriveEffectiveTelemetry(sw, DEFAULT_MOD_RACK);
      return {
        slotLabel: `Candidate ${i + 1}`,
        sw,
        color: '#94A3B8',
        metrics: [
          { label: 'f₀ Fundamental', value: `${sw.acousticSignature.fundamentalHz} Hz` },
          { label: 'Spectral Centroid', value: `${tel.spectralCentroidHz} Hz` },
          { label: 'Bottom Peak / Click', value: `${sw.acousticSignature.bottomOutHz} Hz / ${Math.round(sw.acousticSignature.clickPresence * 100)}%` },
        ],
      };
    }),
    spectrumOverlays: group.map((sw, i) => ({ label: labels[i], color: COLORS[i], bins: estimateSpectrumCurve(sw, DEFAULT_MOD_RACK) })),
    primaryAudioSwitch: anchor,
    hintText: `${anchor.name} anchors at ${anchor.acousticSignature.fundamentalHz} Hz f₀ fundamental with ${deriveEffectiveTelemetry(anchor, DEFAULT_MOD_RACK).spectralCentroidHz} Hz centroid.`,
    options: group.map((_, i) => labels[i]),
    correctAnswer: labels[targetIdx],
    explanation: `${anchor.name} corresponds to ${labels[targetIdx]} (${anchor.acousticSignature.fundamentalHz} Hz f₀, ${anchor.acousticSignature.bottomOutHz} Hz bottom peak, ${deriveEffectiveTelemetry(anchor, DEFAULT_MOD_RACK).spectralCentroidHz} Hz centroid).`,
    tier,
  };
}
