import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { SwitchProfile } from '../types/switch';
import { deriveEffectiveTelemetry, hzToWavelengthMm } from './acousticTelemetry';
import { computeMechanicalCalculus } from './mechanicalMath';
import { buildNerdMetricSummary } from './nerdTriviaMetrics';
import type { NerdTriviaQuestion } from './nerdTriviaVisuals';
import { estimateSpectrumCurve } from './spectrumEstimate';
import { shuffleArray } from './triviaShared';

const GF_MM_TO_MJ = 0.00980665;
const COLORS = ['#F59E0B', '#06B6D4', '#E11D48', '#10B981'];

function uniqueNumericOptions(correct: number, step: number, unit: string, decimals: number): string[] {
  const vals = new Set<number>([Number(correct.toFixed(decimals))]);
  const offsets = [-3, -2, -1, 1, 2, 3];
  for (const off of shuffleArray(offsets)) {
    const candidate = Number((correct + off * step).toFixed(decimals));
    if (candidate > 0) vals.add(candidate);
    if (vals.size >= 4) break;
  }
  return shuffleArray(Array.from(vals).map((v) => `${v.toFixed(decimals)} ${unit}`));
}

export function buildFormulaCalcQuestion(
  pool: SwitchProfile[],
  anchor: SwitchProfile,
  tier: 1 | 2 | 3 | 4,
  roundIndex: number
): NerdTriviaQuestion | null {
  const calc = computeMechanicalCalculus(anchor);
  const tel = deriveEffectiveTelemetry(anchor, DEFAULT_MOD_RACK);
  const mode = (roundIndex + tier) % 4;

  if (mode === 0) {
    // Trapezoidal linear work approximation from visible Preload, Bottom-Out, and Total Travel
    const workMj = Number((0.5 * (calc.preloadGf + anchor.bottomOutForce) * anchor.totalTravel * GF_MM_TO_MJ).toFixed(2));
    return {
      id: `nerd-calc-work-${roundIndex}-${anchor.id}`,
      category: 'Calculus · Linear Work Approximation',
      prompt: `Using the visible Preload, Bottom-Out force, and Total Travel of ${anchor.name}, calculate the trapezoidal linear work integral W (mJ).`,
      formula: 'W = 0.5 × (F_pre + F_bot) × d_total × 0.009807  [units: gf·mm → mJ]',
      subjects: [{
        slotLabel: 'DUT Spec',
        sw: anchor,
        color: COLORS[0],
        metrics: [
          { label: 'Preload (F_pre)', value: `${calc.preloadGf} gf` },
          { label: 'Bottom-Out (F_bot)', value: `${anchor.bottomOutForce} gf` },
          { label: 'Total Travel (d_total)', value: `${anchor.totalTravel.toFixed(2)} mm` },
          { label: 'Actual Curve Work', value: `${calc.totalWorkMj} mJ` },
        ],
      }],
      forceOverlays: [{ sw: anchor, springSwapWeight: null, color: COLORS[0], label: anchor.name }],
      primaryAudioSwitch: anchor,
      hintText: `Average force = ${(0.5 * (calc.preloadGf + anchor.bottomOutForce)).toFixed(1)} gf, multiplied by ${anchor.totalTravel.toFixed(2)} mm and 0.009807.`,
      options: uniqueNumericOptions(workMj, 0.25, 'mJ', 2),
      correctAnswer: `${workMj.toFixed(2)} mJ`,
      explanation: `0.5 × (${calc.preloadGf} + ${anchor.bottomOutForce}) × ${anchor.totalTravel.toFixed(2)} × 0.009807 = ${workMj.toFixed(2)} mJ linear estimate.`,
      tier,
    };
  }

  if (mode === 1) {
    // Post-actuation spring slope k = (F_bot - F_act) / (d_total - d_pre)
    const span = anchor.totalTravel - anchor.preTravel;
    if (span < 0.8) return null;
    const k = Number(((anchor.bottomOutForce - anchor.actuationForce) / span).toFixed(2));
    if (k <= 1) return null;
    return {
      id: `nerd-calc-slope-${roundIndex}-${anchor.id}`,
      category: 'Mechanics · Post-Actuation Spring Rate',
      prompt: `From ${anchor.name}'s visible telemetry, compute its average post-actuation spring rate k between actuation and bottom-out.`,
      formula: 'k = (F_bot − F_act) / (d_total − d_pre)  [units: gf/mm]',
      subjects: [{
        slotLabel: 'DUT Spec',
        sw: anchor,
        color: COLORS[0],
        metrics: [
          { label: 'Actuation Force (F_act)', value: `${anchor.actuationForce} gf` },
          { label: 'Bottom-Out Force (F_bot)', value: `${anchor.bottomOutForce} gf` },
          { label: 'Pre-Travel (d_pre)', value: `${anchor.preTravel.toFixed(2)} mm` },
          { label: 'Total Travel (d_total)', value: `${anchor.totalTravel.toFixed(2)} mm` },
        ],
      }],
      forceOverlays: [{ sw: anchor, springSwapWeight: null, color: COLORS[0], label: anchor.name }],
      primaryAudioSwitch: anchor,
      hintText: `ΔF = ${anchor.bottomOutForce - anchor.actuationForce} gf across Δd = ${span.toFixed(2)} mm.`,
      options: uniqueNumericOptions(k, 1.1, 'gf/mm', 2),
      correctAnswer: `${k.toFixed(2)} gf/mm`,
      explanation: `(${anchor.bottomOutForce} − ${anchor.actuationForce}) / (${anchor.totalTravel.toFixed(2)} − ${anchor.preTravel.toFixed(2)}) = ${k.toFixed(2)} gf/mm.`,
      tier,
    };
  }

  if (mode === 2) {
    // Explicit f0 Fundamental vs Spectral Centroid ratio / wavelength
    const f0 = anchor.acousticSignature.fundamentalHz;
    const centroid = tel.spectralCentroidHz;
    const ratio = Number((centroid / Math.max(1, f0)).toFixed(2));
    const waveMm = hzToWavelengthMm(f0);
    return {
      id: `nerd-calc-ratio-${roundIndex}-${anchor.id}`,
      category: 'Acoustics · Centroid-to-f₀ Ratio',
      prompt: `Using ${anchor.name}'s telemetry below, compute its Spectral Centroid / f₀ Fundamental ratio (higher = brighter harmonic balance).`,
      formula: 'Brightness Ratio = Spectral Centroid (Hz) / f₀ Fundamental (Hz)  ·  λ₀ = 343,000 / f₀ mm',
      subjects: [{
        slotLabel: 'DUT Telemetry',
        sw: anchor,
        color: COLORS[0],
        metrics: [
          { label: 'f₀ Fundamental', value: `${f0} Hz (λ₀ ≈ ${waveMm} mm)` },
          { label: 'Spectral Centroid', value: `${centroid} Hz` },
          { label: 'Bottom-Out Peak', value: `${anchor.acousticSignature.bottomOutHz} Hz` },
        ],
      }],
      spectrumOverlays: [{ label: anchor.name, color: COLORS[0], bins: estimateSpectrumCurve(anchor, DEFAULT_MOD_RACK) }],
      bandBars: [{ label: anchor.name, color: COLORS[0], ...tel.bandEnergyPct }],
      primaryAudioSwitch: anchor,
      hintText: `Divide ${centroid} Hz (centroid) by ${f0} Hz (f₀ fundamental) — do not divide by the bottom-out peak.`,
      options: uniqueNumericOptions(ratio, 0.8, '×', 2),
      correctAnswer: `${ratio.toFixed(2)} ×`,
      explanation: `${centroid} Hz / ${f0} Hz = ${ratio.toFixed(2)}×. Fundamental f₀ (${f0} Hz) anchors pitch while centroid (${centroid} Hz) tracks energy-weighted brightness.`,
      tier,
    };
  }

  // Explicit Tolerance Band Test: exactly 1 switch inside target ± 2.0 gf, all distractors >= 4.0 gf away
  const targetGf = anchor.bottomOutForce;
  const tol = 2.0;
  const farPeers = shuffleArray(pool.filter((s) => s.id !== anchor.id && Math.abs(s.bottomOutForce - targetGf) >= 4.5)).slice(0, tier >= 3 ? 3 : 2);
  if (farPeers.length < 2) return null;
  const group = shuffleArray([anchor, ...farPeers]);
  return {
    id: `nerd-calc-tol-${roundIndex}-${anchor.id}`,
    category: 'Tolerance Test · Bottom-Out Spec',
    prompt: `Tolerance Check (±${tol.toFixed(1)} gf): Given a target spec of ${targetGf.toFixed(1)} gf ± ${tol.toFixed(1)} gf, which switch passes inside tolerance?`,
    formula: `Pass condition: |F_bot − ${targetGf.toFixed(1)}| ≤ ${tol.toFixed(1)} gf  (range ${(targetGf - tol).toFixed(1)}–${(targetGf + tol).toFixed(1)} gf)`,
    subjects: group.map((sw, i) => ({
      slotLabel: `DUT ${String.fromCharCode(65 + i)}`,
      sw,
      color: COLORS[i],
      metrics: buildNerdMetricSummary(sw, false),
    })),
    forceOverlays: group.map((sw, i) => ({ sw, springSwapWeight: null, color: COLORS[i], label: sw.name })),
    primaryAudioSwitch: anchor,
    hintText: `Check each switch's bottom-out force against [${(targetGf - tol).toFixed(1)}, ${(targetGf + tol).toFixed(1)}] gf.`,
    options: group.map((s) => s.name),
    correctAnswer: anchor.name,
    explanation: `Only ${anchor.name} (${anchor.bottomOutForce} gf) satisfies |F_bot − ${targetGf.toFixed(1)}| ≤ ${tol.toFixed(1)} gf.`,
    tier,
  };
}
