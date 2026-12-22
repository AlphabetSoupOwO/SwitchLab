import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { SwitchProfile } from '../types/switch';
import { deriveEffectiveTelemetry, hzToMusicalNote } from './acousticTelemetry';
import { computeMechanicalCalculus } from './mechanicalMath';
import { buildFormulaCalcQuestion } from './nerdTriviaCalcQuestions';
import { buildNerdMetricSummary, pickNerdPool } from './nerdTriviaMetrics';
import {
  buildBrandShowdownQuestion, buildEnvironmentModQuestion, buildVisualSpectrumAttribution,
  toRadarVec, type NerdTriviaQuestion,
} from './nerdTriviaVisuals';
import { estimateSpectrumCurve } from './spectrumEstimate';
import { getEndlessTier, shuffleArray, type TriviaDifficulty } from './triviaShared';

export type { NerdTriviaQuestion };
const COLORS = ['#F59E0B', '#06B6D4', '#E11D48', '#10B981'];

function l1Distance(a: number[], b: number[]): number {
  return a.reduce((sum, val, i) => sum + Math.abs(val - b[i]), 0);
}

export function generateNerdTriviaQuestion(
  switches: SwitchProfile[],
  difficulty: TriviaDifficulty,
  roundIndex: number,
  usedIds: Set<string>,
  depth = 0
): NerdTriviaQuestion | null {
  if (depth > 8) return null;
  const pool = pickNerdPool(switches);
  const unused = pool.filter((s) => !usedIds.has(s.id));
  if (unused.length === 0) return null;

  const tier: 1 | 2 | 3 | 4 =
    difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : difficulty === 'hard' ? 3 : getEndlessTier(roundIndex);
  const anchor = unused[Math.floor(Math.random() * unused.length)];

  const archetypes = [
    'formula-calc', 'env-mod-opt', 'brand-showdown', 'visual-spectrum',
    'tight-spring-skill', 'compare-work', 'blind-curve-pair', 'radar-match', 'harmonic-pitch',
  ];
  const arch = archetypes[(roundIndex + Math.floor(Math.random() * archetypes.length)) % archetypes.length];

  if (arch === 'formula-calc') {
    const q = buildFormulaCalcQuestion(pool, anchor, tier, roundIndex);
    if (q) return q;
  }

  if (arch === 'brand-showdown' && tier >= 2) {
    const q = buildBrandShowdownQuestion(switches, tier, roundIndex);
    if (q) return q;
  }

  if (arch === 'env-mod-opt') {
    const q = buildEnvironmentModQuestion(pool, anchor, tier, roundIndex);
    if (q) return q;
  }

  if (arch === 'visual-spectrum') {
    const q = buildVisualSpectrumAttribution(pool, anchor, tier, roundIndex);
    if (q) return q;
  }

  // Spring force & work integral comparison — strict visible margins, zero hidden tie-breakers.
  if (arch === 'tight-spring-skill' || arch === 'compare-work') {
    const count = tier >= 4 ? 4 : tier >= 2 ? 3 : 2;
    const askSpring = arch === 'tight-spring-skill';
    const minMargin = askSpring ? 2 : 0.2;
    const baseMetric = (sw: SwitchProfile) =>
      askSpring ? sw.bottomOutForce : computeMechanicalCalculus(sw).totalWorkMj;

    const anchorVal = baseMetric(anchor);
    const eligible = pool.filter((s) => s.id !== anchor.id && Math.abs(baseMetric(s) - anchorVal) >= minMargin);
    const peers = (tier >= 3
      ? [...eligible].sort((a, b) => Math.abs(baseMetric(a) - anchorVal) - Math.abs(baseMetric(b) - anchorVal))
      : shuffleArray(eligible)
    ).slice(0, count - 1);
    const group = shuffleArray([anchor, ...peers]);
    if (group.length < 2) return generateNerdTriviaQuestion(switches, difficulty, roundIndex + 1, usedIds, depth + 1);

    const scored = group.map((sw) => {
      const calc = computeMechanicalCalculus(sw);
      return { sw, val: askSpring ? sw.bottomOutForce : calc.totalWorkMj, bottom: sw.bottomOutForce, work: calc.totalWorkMj };
    });
    const sorted = [...scored].sort((a, b) => b.val - a.val);
    if (sorted[0].val - sorted[1].val < minMargin) {
      return generateNerdTriviaQuestion(switches, difficulty, roundIndex + 1, usedIds, depth + 1);
    }
    const winner = sorted[0];

    return {
      id: `nerd-mech-${roundIndex}-${anchor.id}`,
      category: askSpring ? 'Bottom-Out Force Showdown' : 'Mechanical Work Integral',
      prompt: askSpring
        ? `Compare these ${group.length} switches via their Force-Travel curves and telemetry. Which switch has the HEAVIEST bottom-out force (gf)?`
        : `Compare these ${group.length} switches' Force Curves and telemetry. Which absorbs the HIGHEST total mechanical work W (mJ)?`,
      formula: askSpring
        ? 'Maximize F_bot (gf) at full travel · strict margin ≥ 2 gf between #1 and #2'
        : 'W = ∫ F(x) dx ≈ Σ ½(F_i + F_{i+1})·Δx × 0.009807 mJ · strict margin ≥ 0.20 mJ',
      subjects: group.map((sw, i) => ({
        slotLabel: `Switch ${String.fromCharCode(65 + i)}`,
        sw,
        color: COLORS[i],
        metrics: askSpring
          ? [
              { label: 'Preload → Actuation', value: `${computeMechanicalCalculus(sw).preloadGf} g → ${sw.actuationForce} g` },
              { label: 'Bottom-Out Force', value: `${sw.bottomOutForce} gf` },
              { label: 'Spring Rate / Travel', value: `${computeMechanicalCalculus(sw).springRateGfPerMm} gf/mm · ${sw.totalTravel} mm` },
              { label: 'Total Work', value: `${computeMechanicalCalculus(sw).totalWorkMj} mJ` },
            ]
          : buildNerdMetricSummary(sw, true),
      })),
      forceOverlays: group.map((sw, i) => ({ sw, springSwapWeight: null, color: COLORS[i], label: sw.name })),
      radarOverlays: group.map((sw, i) => ({ label: sw.name, color: COLORS[i], values: toRadarVec(sw) })),
      primaryAudioSwitch: anchor,
      hintText: askSpring
        ? `Read peak gf at full travel: ${winner.sw.name} hits ${winner.bottom} gf vs runner-up ${sorted[1].bottom} gf.`
        : `Total work integrates force over full stroke: ${winner.work} mJ vs runner-up ${sorted[1].work} mJ.`,
      options: group.map((s) => s.name),
      correctAnswer: winner.sw.name,
      explanation: `${winner.sw.name} leads at ${askSpring ? `${winner.bottom} gf bottom-out` : `${winner.work} mJ total work`} (runner-up: ${sorted[1].sw.name} at ${askSpring ? `${sorted[1].bottom} gf` : `${sorted[1].work} mJ`}).`,
      tier,
    };
  }

  if (arch === 'radar-match') {
    const count = tier >= 3 ? 3 : 2;
    const anchorVec = toRadarVec(anchor);
    const separated = pool.filter((s) => s.id !== anchor.id && l1Distance(toRadarVec(s), anchorVec) >= 22);
    if (separated.length < count - 1) return generateNerdTriviaQuestion(switches, difficulty, roundIndex + 1, usedIds, depth + 1);
    const peers = shuffleArray(separated).slice(0, count - 1);
    const group = shuffleArray([anchor, ...peers]);
    return {
      id: `nerd-radar-${roundIndex}-${anchor.id}`,
      category: '6-Axis Radar Attribution',
      prompt: 'One switch’s 6-axis radar polygon is plotted in Amber. Using the visible telemetry and spring/decay values, which switch matches it?',
      formula: 'Stiffness = round((k / 14) × 100)  ·  Decay Index = round((decayMs / 75) × 100)',
      subjects: group.map((sw, i) => {
        const v = toRadarVec(sw);
        return {
          slotLabel: `Option ${i + 1}`,
          sw,
          color: '#94A3B8',
          metrics: [
            ...buildNerdMetricSummary(sw, false).slice(0, 4),
            { label: 'Warm / Crisp / Smooth', value: `${v[0]} / ${v[1]} / ${v[2]}` },
            { label: 'Control / Stiff / Decay', value: `${v[3]} / ${v[4]} / ${v[5]}` },
          ],
        };
      }),
      radarOverlays: [{ label: 'Target Radar Profile', color: '#F59E0B', values: anchorVec }],
      primaryAudioSwitch: anchor,
      hintText: `Match Warmth (${anchorVec[0]}), Stiffness (${anchorVec[4]}), and Decay (${anchorVec[5]}).`,
      options: group.map((s) => s.name),
      correctAnswer: anchor.name,
      explanation: `${anchor.name} has radar vector [${anchorVec.join(' / ')}] across Warmth, Crisp, Smooth, Control, Stiff, and Decay.`,
      tier,
    };
  }

  if (arch === 'blind-curve-pair') {
    const partnerPool = pool.filter(
      (s) => s.id !== anchor.id && (Math.abs(s.bottomOutForce - anchor.bottomOutForce) >= 6 || Math.abs(s.totalTravel - anchor.totalTravel) >= 0.35)
    );
    const partner = shuffleArray(partnerPool)[0];
    if (!partner) return generateNerdTriviaQuestion(switches, difficulty, roundIndex + 1, usedIds, depth + 1);
    const swapOrder = Math.random() > 0.5;
    const amberSw = swapOrder ? partner : anchor;
    const cyanSw = swapOrder ? anchor : partner;
    return {
      id: `nerd-blind-${roundIndex}-${anchor.id}`,
      category: 'Blind Force-Curve Attribution',
      prompt: `Two anonymized curves are plotted (Amber vs Cyan). Based on the telemetry below, which curve belongs to ${anchor.name}?`,
      formula: 'Trace endpoints (0 mm preload, d_total bottom-out gf) and tactile drop peak − valley',
      subjects: [anchor, partner].map((sw, i) => ({
        slotLabel: i === 0 ? 'Target Spec' : 'Comparison Spec',
        sw,
        color: '#94A3B8',
        metrics: buildNerdMetricSummary(sw, true),
      })),
      forceOverlays: [
        { sw: amberSw, springSwapWeight: null, color: '#F59E0B', label: 'Amber Curve' },
        { sw: cyanSw, springSwapWeight: null, color: '#06B6D4', label: 'Cyan Curve' },
      ],
      primaryAudioSwitch: anchor,
      hintText: `${anchor.name} bottoms out at ${anchor.bottomOutForce} gf at ${anchor.totalTravel} mm (tactile drop: ${computeMechanicalCalculus(anchor).tactileDropGf} gf).`,
      options: ['Amber Curve', 'Cyan Curve'],
      correctAnswer: amberSw.id === anchor.id ? 'Amber Curve' : 'Cyan Curve',
      explanation: `${anchor.name} (${anchor.bottomOutForce} gf bottom-out, ${anchor.totalTravel} mm travel) traces the ${amberSw.id === anchor.id ? 'Amber' : 'Cyan'} curve.`,
      tier,
    };
  }

  const tel = deriveEffectiveTelemetry(anchor, DEFAULT_MOD_RACK);
  const f0 = anchor.acousticSignature.fundamentalHz;
  const correctNote = hzToMusicalNote(f0);
  const wrongNotes = shuffleArray(['C2', 'E2', 'G2', 'A2', 'C3', 'D#3', 'F3', 'G#3', 'A3', 'C4', 'E4'].filter((n) => n !== correctNote)).slice(0, 3);
  return {
    id: `nerd-pitch-${roundIndex}-${anchor.id}`,
    category: 'Harmonic Pitch Calibration',
    prompt: `Inspect ${anchor.name}'s spectrum and telemetry (${f0} Hz f₀ fundamental vs ${tel.spectralCentroidHz} Hz spectral centroid). Which musical pitch maps closest to its f₀ fundamental?`,
    formula: 'MIDI = round(69 + 12 · log₂(f₀ / 440))  ·  Use f₀ (fundamental), NOT spectral centroid',
    subjects: [{ slotLabel: 'DUT Telemetry', sw: anchor, color: '#F59E0B', metrics: buildNerdMetricSummary(anchor, true, true) }],
    spectrumOverlays: [{ label: anchor.name, color: '#F59E0B', bins: estimateSpectrumCurve(anchor, DEFAULT_MOD_RACK) }],
    bandBars: [{ label: anchor.name, color: '#F59E0B', ...tel.bandEnergyPct }],
    primaryAudioSwitch: anchor,
    hintText: 'Reference: A2 = 110 Hz, C3 = 130.8 Hz, A3 = 220 Hz, C4 = 261.6 Hz, A4 = 440 Hz. Ignore spectral centroid for pitch.',
    options: shuffleArray([correctNote, ...wrongNotes]),
    correctAnswer: correctNote,
    explanation: `${f0} Hz f₀ fundamental maps closest to ${correctNote} (its ${tel.spectralCentroidHz} Hz spectral centroid measures overall brightness, not fundamental pitch).`,
    tier,
  };
}
