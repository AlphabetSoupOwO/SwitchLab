import type { ModRackState, SwitchProfile } from '../types/switch';
import { computeMechanicalCalculus } from './mechanicalMath';
import { computeCatalogPercentiles } from './switchPercentiles';
import { estimateSwitchDba } from './switchProfiler';

export interface SlotDeltaMetric {
  id: 'weight' | 'travel' | 'volume' | 'pitch' | 'effort';
  label: string;
  deltaText: string;
  detailText: string;
  changed: boolean;
}

export interface PeerHighlight {
  label: string;
  value: string;
  detail: string;
}

function getEffectiveBottomOut(sw: SwitchProfile, mods?: ModRackState): number {
  if (mods && !mods.bypassed && mods.springSwapWeight) return mods.springSwapWeight;
  return sw.bottomOutForce;
}

function getEffectiveSpringSwap(mods?: ModRackState): number | null {
  if (mods && !mods.bypassed && mods.springSwapWeight) return mods.springSwapWeight;
  return null;
}

function signNum(val: number, decimals = 0): string {
  const fixed = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
  return val > 0 ? `+${fixed}` : fixed.replace('-', '−');
}

export function buildSlotVsReferenceDeltas(
  sw: SwitchProfile,
  effectiveMods: ModRackState,
  refSw: SwitchProfile,
  refMods?: ModRackState
): SlotDeltaMetric[] {
  const curWeight = getEffectiveBottomOut(sw, effectiveMods);
  const refWeight = getEffectiveBottomOut(refSw, refMods);
  const weightDiff = curWeight - refWeight;

  const travelDiff = Number((sw.totalTravel - refSw.totalTravel).toFixed(1));
  const curDba = estimateSwitchDba(sw);
  const refDba = estimateSwitchDba(refSw);
  const dbaDiff = Math.round(curDba - refDba);

  const pitchDiff = Math.round(sw.acousticSignature.fundamentalHz - refSw.acousticSignature.fundamentalHz);

  const curMech = computeMechanicalCalculus(sw, getEffectiveSpringSwap(effectiveMods));
  const refMech = computeMechanicalCalculus(refSw, getEffectiveSpringSwap(refMods));
  const workDiff = Number((curMech.totalWorkMj - refMech.totalWorkMj).toFixed(2));

  return [
    {
      id: 'weight',
      label: 'Bottom-out',
      deltaText: Math.abs(weightDiff) <= 1 ? 'Same weight' : `${signNum(weightDiff)}g ${weightDiff > 0 ? 'heavier' : 'lighter'}`,
      detailText: `${curWeight}g vs ${refWeight}g`,
      changed: Math.abs(weightDiff) > 1,
    },
    {
      id: 'travel',
      label: 'Travel',
      deltaText: Math.abs(travelDiff) < 0.1 ? 'Same travel' : `${signNum(travelDiff, 1)} mm ${travelDiff > 0 ? 'deeper' : 'shorter'}`,
      detailText: `${sw.totalTravel.toFixed(1)} vs ${refSw.totalTravel.toFixed(1)} mm`,
      changed: Math.abs(travelDiff) >= 0.1,
    },
    {
      id: 'volume',
      label: 'Est. volume',
      deltaText: Math.abs(dbaDiff) <= 1 ? 'Similar loudness' : `~${Math.abs(dbaDiff)} dBA ${dbaDiff > 0 ? 'louder' : 'quieter'}`,
      detailText: `~${curDba} vs ~${refDba} dBA`,
      changed: Math.abs(dbaDiff) > 1,
    },
    {
      id: 'pitch',
      label: 'Core pitch',
      deltaText: Math.abs(pitchDiff) <= 15 ? 'Similar pitch' : `${pitchDiff > 0 ? 'Brighter' : 'Deeper'} (${signNum(pitchDiff)} Hz)`,
      detailText: `${sw.acousticSignature.fundamentalHz} vs ${refSw.acousticSignature.fundamentalHz} Hz`,
      changed: Math.abs(pitchDiff) > 15,
    },
    {
      id: 'effort',
      label: 'Stroke work',
      deltaText: Math.abs(workDiff) < 0.08 ? 'Similar effort' : `${signNum(workDiff, 2)} mJ ${workDiff > 0 ? 'firmer' : 'easier'}`,
      detailText: `${curMech.totalWorkMj.toFixed(2)} vs ${refMech.totalWorkMj.toFixed(2)} mJ`,
      changed: Math.abs(workDiff) >= 0.08,
    },
  ];
}

export function buildReferencePeerHighlights(
  sw: SwitchProfile,
  catalog: SwitchProfile[]
): { peerLabel: string; peerCount: number; items: PeerHighlight[] } | null {
  if (!catalog || catalog.length < 4) return null;
  const pct = computeCatalogPercentiles(sw, catalog);

  const weightText =
    pct.heavierThanPct >= 55
      ? `Heavier than ${pct.heavierThanPct}%`
      : pct.heavierThanPct <= 45
        ? `Lighter than ${100 - pct.heavierThanPct}%`
        : 'Mid-weight';

  const pitchText =
    pct.deeperPitchThanPct >= 55
      ? `Deeper than ${pct.deeperPitchThanPct}%`
      : pct.deeperPitchThanPct <= 45
        ? `Brighter than ${100 - pct.deeperPitchThanPct}%`
        : 'Balanced pitch';

  const smoothText = pct.smoothnessTopPct <= 50 ? `Top ${pct.smoothnessTopPct}%` : `Lower ${100 - pct.smoothnessTopPct}%`;
  const quietText = pct.quietnessTopPct <= 50 ? `Top ${pct.quietnessTopPct}%` : `Lower ${100 - pct.quietnessTopPct}%`;

  return {
    peerLabel: pct.peerLabel,
    peerCount: pct.peerCount,
    items: [
      { label: 'Spring weight', value: weightText, detail: `${sw.bottomOutForce}g bottom-out` },
      { label: 'Core pitch', value: pitchText, detail: `${sw.acousticSignature.fundamentalHz} Hz fundamental` },
      { label: 'Smoothness', value: smoothText, detail: `Among ${pct.peerLabel}` },
      { label: 'Quietness', value: quietText, detail: `~${estimateSwitchDba(sw)} dBA est.` },
    ],
  };
}
