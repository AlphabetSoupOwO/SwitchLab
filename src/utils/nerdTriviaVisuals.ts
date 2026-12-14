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
  values: number[]; // Warmth, Crispness, Smoothness, Control, Stiffness, Decay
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
    const avgWarmth = Math.round(list.reduce((s, x) => s + (x.ratings ?? computeDerivedRatings(x)).warmth, 0) / list.length);
    const avgSmooth = Math.round(list.reduce((s, x) => s + (x.ratings ?? computeDerivedRatings(x)).smoothness, 0) / list.length);
    const tels = list.map((x) => deriveEffectiveTelemetry(x, DEFAULT_MOD_RACK));
    const avgSub = Math.round(tels.reduce((s, t) => s + t.bandEnergyPct.subBass, 0) / tels.length);
    const avgBody = Math.round(tels.reduce((s, t) => s + t.bandEnergyPct.body, 0) / tels.length);
    const avgPres = Math.round(tels.reduce((s, t) => s + t.bandEnergyPct.presence, 0) / tels.length);
    const avgAir = Math.max(0, 100 - avgSub - avgBody - avgPres);
    const avgVec = [0, 1, 2, 3, 4, 5].map((axis) => Math.round(list.reduce((s, x) => s + toRadarVec(x)[axis], 0) / list.length));
    return { brand, list, idx, avgFund, avgRate, avgWarmth, avgSmooth, avgSub, avgBody, avgPres, avgAir, avgVec };
  });

  const metricMode = roundIndex % 2 === 0 ? 'deepest-fund' : 'steepest-rate';
  const sorted = [...summaries].sort((a, b) =>
    metricMode === 'deepest-fund' ? a.avgFund - b.avgFund : b.avgRate - a.avgRate
  );
  if ((metricMode === 'deepest-fund' && sorted[0].avgFund === sorted[1].avgFund) || (metricMode === 'steepest-rate' && sorted[0].avgRate === sorted[1].avgRate)) {
    return null;
  }

  return {
    id: `nerd-brand-${roundIndex}-${sorted[0].brand}`,
    category: 'Catalog Brand Comparison',
    prompt:
      metricMode === 'deepest-fund'
        ? `Compare these ${summaries.length} manufacturers across the catalog. Which brand averages the DEEPEST fundamental pitch (lowest Hz)?`
        : `Compare these ${summaries.length} manufacturers' average force-travel mechanics. Which brand averages the STEEPEST spring rate (gf/mm)?`,
    subjects: summaries.map((b) => ({
      slotLabel: b.brand,
      sw: b.list[0],
      color: COLORS[b.idx],
      metrics: [
        { label: 'Catalog Samples', value: `${b.list.length} switches` },
        { label: 'Avg Smooth / Warmth', value: `${b.avgSmooth} / ${b.avgWarmth}` },
        { label: 'Sample Flagship', value: b.list[0].name },
      ],
    })),
    radarOverlays: summaries.map((b) => ({ label: b.brand, color: COLORS[b.idx], values: b.avgVec })),
    bandBars: summaries.map((b) => ({ label: b.brand, color: COLORS[b.idx], subBass: b.avgSub, body: b.avgBody, presence: b.avgPres, air: b.avgAir })),
    primaryAudioSwitch: sorted[0].list[0],
    hintText:
      metricMode === 'deepest-fund'
        ? `Higher sub-bass + body band % pulls average fundamental pitch down (${sorted[0].brand}: ${sorted[0].avgSub}% sub-bass).`
        : `Look at Stiffness on the 6-axis radar polygon (${sorted[0].brand} stiffness index ${sorted[0].avgVec[4]} vs ${sorted[1].avgVec[4]}).`,
    options: summaries.map((b) => b.brand),
    correctAnswer: sorted[0].brand,
    explanation:
      metricMode === 'deepest-fund'
        ? `${sorted[0].brand} averages ${sorted[0].avgFund}Hz fundamental across ${sorted[0].list.length} catalog switches (vs ${sorted[1].brand} at ${sorted[1].avgFund}Hz).`
        : `${sorted[0].brand} averages ${sorted[0].avgRate} gf/mm spring rate (vs ${sorted[1].brand} at ${sorted[1].avgRate} gf/mm).`,
    tier,
  };
}

export function buildEnvironmentModQuestion(
  pool: SwitchProfile[],
  anchor: SwitchProfile,
  tier: 1 | 2 | 3 | 4,
  roundIndex: number
): NerdTriviaQuestion {
  const candidates = shuffleArray(PLAYGROUND_MOD_TASTERS).slice(0, tier >= 3 ? 4 : 3);
  const forSilentEnv = Math.random() > 0.45;
  const evals = candidates.map((m, i) => {
    const tel = deriveEffectiveTelemetry(anchor, m.mods);
    const highLeak = tel.bandEnergyPct.presence + tel.bandEnergyPct.air;
    const quietScore = tel.crestFactorDb + highLeak * 0.45 + (m.mods.plateMaterial === 'brass' ? 6 : 0);
    const thockScore = tel.bandEnergyPct.subBass * 2.2 - tel.spectralCentroidHz * 0.015;
    return { m, i, tel, highLeak, quietScore, thockScore };
  });

  const sorted = [...evals].sort((a, b) => (forSilentEnv ? a.quietScore - b.quietScore : b.thockScore - a.thockScore));
  const winner = sorted[0];

  return {
    id: `nerd-env-${roundIndex}-${anchor.id}`,
    category: 'Environment Acoustic Engineering',
    prompt: forSilentEnv
      ? `Target Environment: Shared Open Office (~48 dBA floor). Inspect the spectrum curves and energy bands on ${anchor.name}. Which mod build minimizes harsh high-band presence & transient crest?`
      : `Target Environment: Late-Night Deep Sub-Bass Desk. Inspect the spectrum curves on ${anchor.name}. Which mod build maximizes <250Hz sub-bass energy and pulls Spectral Centroid lowest?`,
    subjects: evals.map((e) => ({
      slotLabel: e.m.name,
      sw: anchor,
      color: COLORS[e.i],
      metrics: [
        { label: 'Plate / Mount / Cap', value: `${e.m.mods.plateMaterial} · ${e.m.mods.mountStyle} · ${e.m.mods.keycapProfile}` },
        { label: 'Lube / PE / Tape', value: `${e.m.mods.lube205g0}% · ${e.m.mods.peFoam}% · ${e.m.mods.tapeMod}L` },
        { label: 'Crest / Decay60', value: `${e.tel.crestFactorDb} dB · ${e.tel.decay60Ms} ms` },
      ],
    })),
    spectrumOverlays: evals.map((e) => ({ label: e.m.name, color: COLORS[e.i], bins: estimateSpectrumCurve(anchor, e.m.mods) })),
    bandBars: evals.map((e) => ({ label: e.m.name, color: COLORS[e.i], ...e.tel.bandEnergyPct })),
    primaryAudioSwitch: pool.find((s) => s.type === (forSilentEnv ? 'silent' : 'linear')) || anchor,
    hintText: forSilentEnv
      ? `Lowest Presence + Air % (${winner.highLeak}%) + lowest Crest Factor (${winner.tel.crestFactorDb} dB) disappears best into office murmur.`
      : `Soft PP/POM plates + SA/MT3 caps + heavy lube boost Sub-Bass (${winner.tel.bandEnergyPct.subBass}%) while taming 3kHz+ clack.`,
    options: evals.map((e) => e.m.name),
    correctAnswer: winner.m.name,
    explanation: `${winner.m.name} wins for this room: ${winner.tel.bandEnergyPct.subBass}% sub-bass, ${winner.highLeak}% presence+air, ${winner.tel.crestFactorDb} dB crest.`,
    tier,
  };
}

export function buildVisualSpectrumAttribution(
  pool: SwitchProfile[],
  anchor: SwitchProfile,
  tier: 1 | 2 | 3 | 4,
  roundIndex: number
): NerdTriviaQuestion {
  const count = tier >= 3 ? 3 : 2;
  const peers = shuffleArray(pool.filter((s) => s.id !== anchor.id && Math.abs(s.acousticSignature.fundamentalHz - anchor.acousticSignature.fundamentalHz) >= (tier >= 3 ? 25 : 65))).slice(0, count - 1);
  const group = shuffleArray([anchor, ...peers]);
  const labels = ['Spectrum A', 'Spectrum B', 'Spectrum C'];
  const targetIdx = group.findIndex((s) => s.id === anchor.id);

  return {
    id: `nerd-spec-match-${roundIndex}-${anchor.id}`,
    category: 'Visual Spectrum Attribution',
    prompt: `Inspect the anonymized 80Hz–7.5kHz curves below. Which plotted spectrum belongs to ${anchor.name} (${anchor.type} · ${anchor.soundProfile})?`,
    subjects: group.map((sw, i) => ({
      slotLabel: `Candidate ${i + 1}`,
      sw,
      color: '#94A3B8',
      metrics: [
        { label: 'Fundamental / Bottom', value: `${sw.acousticSignature.fundamentalHz}Hz / ${sw.acousticSignature.bottomOutHz}Hz` },
        { label: 'Click / Scratch', value: `${Math.round(sw.acousticSignature.clickPresence * 100)}% / ${Math.round(sw.acousticSignature.scratchFactor * 100)}%` },
      ],
    })),
    spectrumOverlays: group.map((sw, i) => ({ label: labels[i], color: COLORS[i], bins: estimateSpectrumCurve(sw, DEFAULT_MOD_RACK) })),
    primaryAudioSwitch: anchor,
    hintText: `${anchor.name} peaks near ${anchor.acousticSignature.fundamentalHz}Hz fundamental and ${anchor.acousticSignature.bottomOutHz}Hz bottom-out.`,
    options: group.map((_, i) => labels[i]),
    correctAnswer: labels[targetIdx],
    explanation: `${anchor.name} corresponds to ${labels[targetIdx]} (${anchor.acousticSignature.fundamentalHz}Hz fundamental, ${anchor.acousticSignature.bottomOutHz}Hz peak).`,
    tier,
  };
}
