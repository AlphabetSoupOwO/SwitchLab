import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from '../data/switches';
import type { CompareSlotConfig, CompareState, ModRackState, ProviderSample, SwitchProfile } from '../types/switch';
import {
  alignSlotsToSameSource, findMatchingProvider, getStrictSourceKey, isDspEngineProvider,
  isProviderDifferentFromTarget, pickBestNonDspProviderId, resolveSameSourceHierarchy,
  summarizeCompareSourceParity, type SameSourceResolution, type SourceParitySummary,
} from './compareSourceHierarchy';
import { isQuarantinedSwitch } from './switchQuarantine';

export {
  findMatchingProvider, getStrictSourceKey, isDspEngineProvider,
  isProviderDifferentFromTarget, summarizeCompareSourceParity,
};
export type { SameSourceResolution, SourceParitySummary };

export const SLOT_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export const SLOT_COLORS = ['#F59E0B', '#06B6D4', '#10B981', '#A855F7', '#F43F5E', '#3B82F6'] as const;
const SLOT_LIGHT_TEXT_COLORS: Record<string, string> = {
  '#F59E0B': '#B45309',
  '#06B6D4': '#0E7490',
  '#10B981': '#047857',
  '#A855F7': '#7E22CE',
  '#F43F5E': '#BE123C',
  '#3B82F6': '#1D4ED8',
};
export const getReadableSlotColor = (color: string, isDark: boolean): string =>
  isDark ? color : SLOT_LIGHT_TEXT_COLORS[color] || color;
export const getSlotButtonStyle = (color: string, isDark: boolean): { backgroundColor: string; color: string } => ({
  backgroundColor: isDark ? color : SLOT_LIGHT_TEXT_COLORS[color] || color,
  color: isDark ? '#0B0D10' : '#FAF8F5',
});
export const MAX_COMPARE_SLOTS = 6;

export interface ResolvedCompareSlot {
  uid: string;
  index: number;
  label: string;
  keyHint: string;
  color: string;
  sw: SwitchProfile;
  effectiveProvider?: ProviderSample;
  effectiveMods: ModRackState;
  modsOverride: ModRackState | null;
  modSummary: string;
  isSameSourceAsA: boolean;
}

export function createSlotUid(): string {
  return `slot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function normalizeCompareSlots(compare: CompareState, switches: SwitchProfile[]): CompareSlotConfig[] {
  const activePool = switches.filter((sw) => !isQuarantinedSwitch(sw, switches));
  const defaultPool = activePool.length > 0 ? activePool : switches;
  const fallbackA = defaultPool[0]?.id || '';
  const fallbackB = defaultPool[1]?.id || fallbackA;
  const activeIdSet = new Set(activePool.map((sw) => sw.id));
  const base: CompareSlotConfig[] = compare.slots && compare.slots.length >= 2
    ? compare.slots.slice(0, MAX_COMPARE_SLOTS)
    : [
        { uid: 'slot-a', switchId: compare.slotAId || fallbackA, providerId: compare.providerAId || '', modsOverride: null, vacant: true },
        { uid: 'slot-b', switchId: compare.slotBId || fallbackB, providerId: compare.providerBId || '', modsOverride: null, vacant: true },
      ];
  const usedIds = new Set(base.filter((s) => !s.vacant && s.switchId).map((s) => s.switchId));
  return base.map((slot, idx) => {
    let switchId = slot.switchId || (idx === 0 ? fallbackA : fallbackB);
    const vacantIsQuarantined = Boolean(slot.vacant && activePool.length > 0 && !activeIdSet.has(switchId));
    if ((slot.vacant && usedIds.has(switchId)) || vacantIsQuarantined) {
      const alt = defaultPool.find((sw) => !usedIds.has(sw.id)) || defaultPool[0];
      if (alt) {
        switchId = alt.id;
        usedIds.add(alt.id);
      }
    }
    return {
      uid: slot.uid || `slot-${idx}`,
      switchId,
      providerId: slot.providerId || '',
      modsOverride: slot.modsOverride ? { ...DEFAULT_MOD_RACK, ...slot.modsOverride } : null,
      ...(slot.vacant ? { vacant: true } : {}),
    };
  });
}

export function syncCompareWithSlots(compare: CompareState, nextSlots: CompareSlotConfig[], overrides?: Partial<CompareState>): CompareState {
  const clamped = nextSlots.slice(0, MAX_COMPARE_SLOTS);
  const first = clamped[0];
  const second = clamped[1];
  return {
    ...compare,
    ...overrides,
    slots: clamped,
    slotAId: first?.switchId || compare.slotAId,
    providerAId: first?.providerId || compare.providerAId,
    slotBId: second?.switchId || compare.slotBId,
    providerBId: second?.providerId || compare.providerBId,
  };
}

export function syncCompareAligned(
  compare: CompareState,
  nextSlots: CompareSlotConfig[],
  switches: SwitchProfile[],
  overrides?: Partial<CompareState>
): CompareState {
  const aligned = alignSlotsToSameSource(compare, nextSlots, switches, overrides);
  return syncCompareWithSlots(compare, aligned, overrides);
}

export function getCompareSlotLabelMap(compare: CompareState, switches: SwitchProfile[]): Map<string, string> {
  const slots = normalizeCompareSlots(compare, switches);
  const map = new Map<string, string>();
  slots.forEach((slot, idx) => {
    if (!slot.vacant && slot.switchId && !map.has(slot.switchId)) {
      map.set(slot.switchId, SLOT_LABELS[idx] || String(idx + 1));
    }
  });
  return map;
}

export function toggleCompareSwitch(compare: CompareState, switchId: string, switches: SwitchProfile[]): CompareState {
  const slots = normalizeCompareSlots(compare, switches);
  const existingIdx = slots.findIndex((s) => !s.vacant && s.switchId === switchId);

  if (existingIdx !== -1) {
    const remaining = slots.filter((_, idx) => idx !== existingIdx);
    const occupied = remaining.filter((s) => !s.vacant);
    const vacantPool = remaining.filter((s) => s.vacant);
    const usedIds = new Set(occupied.map((s) => s.switchId));
    const fallbackId = switches.find((sw) => !usedIds.has(sw.id))?.id || switches[0]?.id || '';
    const nextSlots: CompareSlotConfig[] = [...occupied, ...vacantPool];
    while (nextSlots.length < Math.max(2, slots.length)) {
      nextSlots.push({
        uid: createSlotUid(),
        switchId: fallbackId,
        providerId: '',
        modsOverride: null,
        vacant: true,
      });
    }
    return syncCompareAligned(compare, nextSlots, switches);
  }

  const vacantIdx = slots.findIndex((s) => Boolean(s.vacant));
  if (vacantIdx !== -1) {
    const nextSlots = slots.map((slot, idx) => (
      idx === vacantIdx
        ? { uid: slot.uid, switchId, providerId: '', modsOverride: null }
        : slot
    ));
    return syncCompareAligned(compare, nextSlots, switches);
  }

  const nextSlots: CompareSlotConfig[] = [
    ...slots.slice(1),
    { uid: createSlotUid(), switchId, providerId: '', modsOverride: null },
  ];
  return syncCompareAligned(compare, nextSlots, switches);
}

export function describeSlotMods(modsOverride: ModRackState | null, globalMods: ModRackState): string {
  if (!modsOverride) return globalMods.bypassed ? 'Global (Stock)' : 'Global Rack';
  if (modsOverride.bypassed) return 'Stock (Unmodded)';
  const preset = BUILT_IN_MOD_PRESETS.find((p) =>
    !p.mods.bypassed &&
    p.mods.peFoam === modsOverride.peFoam &&
    p.mods.lube205g0 === modsOverride.lube205g0 &&
    p.mods.tapeMod === modsOverride.tapeMod &&
    p.mods.plateMaterial === modsOverride.plateMaterial &&
    p.mods.mountStyle === modsOverride.mountStyle &&
    p.mods.springSwapWeight === modsOverride.springSwapWeight &&
    (p.mods.lubeCompound || 'krytox-205g0') === (modsOverride.lubeCompound || 'krytox-205g0') &&
    (p.mods.foamVariant || 'pe-sheet-05') === (modsOverride.foamVariant || 'pe-sheet-05')
  );
  if (preset) return preset.name;
  const parts: string[] = [];
  if (modsOverride.lube205g0 > 0 && modsOverride.lubeCompound && modsOverride.lubeCompound !== 'krytox-205g0') {
    parts.push(modsOverride.lubeCompound.replace('tribosys-', '320').replace('christo-111', 'MCG111'));
  } else if (modsOverride.lube205g0 > 0) parts.push(`Lube ${modsOverride.lube205g0}%`);
  if (modsOverride.peFoam > 0) parts.push(`${(modsOverride.foamVariant || 'pe').split('-')[0].toUpperCase()} ${modsOverride.peFoam}%`);
  if (modsOverride.tapeMod > 0) parts.push(`Tape ${modsOverride.tapeMod}L`);
  if (modsOverride.springSwapWeight) parts.push(`${modsOverride.springSwapWeight}g`);
  parts.push(modsOverride.plateMaterial.toUpperCase());
  return parts.slice(0, 3).join(' · ') || 'Custom Mods';
}

export function resolveCompareSlots(
  rawSlots: CompareSlotConfig[],
  switches: SwitchProfile[],
  globalMods: ModRackState,
  lockSameProvider: boolean,
  allowPerSlotOverrides: boolean,
  rejectDspFallback = false
): { slots: ResolvedCompareSlot[]; sourcePlan: SameSourceResolution | null } {
  const slotSwitches = rawSlots.map((slot) => switches.find((s) => s.id === slot.switchId) || switches[0]);
  const sourcePlan = lockSameProvider ? resolveSameSourceHierarchy(slotSwitches, rejectDspFallback, switches) : null;

  const manualCommonTarget = (() => {
    if (!lockSameProvider || !sourcePlan || sourcePlan.mode !== 'common-scraped') return undefined;
    const requestedId = rawSlots[0]?.providerId || '';
    if (!requestedId || requestedId === 'switchlab-dsp') return undefined;
    const sample = slotSwitches[0]?.providers.find((p) => p.providerId === requestedId);
    if (!sample || isDspEngineProvider(sample)) return undefined;
    return slotSwitches.every((sw) => Boolean(findMatchingProvider(sw, sample))) ? sample : undefined;
  })();

  const planCommonTarget = (() => {
    if (!lockSameProvider || !sourcePlan || sourcePlan.mode !== 'common-scraped' || !sourcePlan.strictKey) return undefined;
    return slotSwitches[0]?.providers.find((p) => getStrictSourceKey(p) === sourcePlan.strictKey);
  })();

  const activeCommonTarget = manualCommonTarget || planCommonTarget;
  const lockedProviderId = sourcePlan
    ? (sourcePlan.mode === 'common-scraped'
        ? (activeCommonTarget?.providerId || sourcePlan.providerId)
        : sourcePlan.mode === 'dsp-fallback'
          ? sourcePlan.providerId
          : '')
    : '';

  const slots: ResolvedCompareSlot[] = rawSlots.map((slot, idx) => {
    const sw = slotSwitches[idx];
    let effectiveProvider: ProviderSample | undefined;
    if (lockSameProvider && sourcePlan) {
      if (activeCommonTarget) {
        effectiveProvider = findMatchingProvider(sw, activeCommonTarget) || sw.providers.find((p) => p.providerId === 'switchlab-dsp') || sw.providers[0];
      } else if (lockedProviderId) {
        effectiveProvider = sw.providers.find((p) => p.providerId === lockedProviderId) || sw.providers[0];
      } else {
        const currentOk = slot.providerId && slot.providerId !== 'switchlab-dsp' && sw.providers.some((p) => p.providerId === slot.providerId);
        const nonDspId = currentOk ? slot.providerId : pickBestNonDspProviderId(sw);
        effectiveProvider = sw.providers.find((p) => p.providerId === nonDspId) || sw.providers[0];
      }
    } else {
      effectiveProvider = sw.providers.find((p) => p.providerId === slot.providerId) || sw.providers[0];
    }
    if (!slot.providerId && !(lockSameProvider && rejectDspFallback) && isQuarantinedSwitch(sw, switches)) {
      effectiveProvider = sw.providers.find((p) => isDspEngineProvider(p)) || effectiveProvider;
    }
    const modsOverride = allowPerSlotOverrides ? slot.modsOverride : null;
    const effectiveMods = modsOverride || globalMods;
    return {
      uid: slot.uid,
      index: idx,
      label: SLOT_LABELS[idx] || String(idx + 1),
      keyHint: String(idx + 1),
      color: SLOT_COLORS[idx % SLOT_COLORS.length],
      sw,
      effectiveProvider,
      effectiveMods,
      modsOverride,
      modSummary: describeSlotMods(modsOverride, globalMods),
      isSameSourceAsA: false,
    };
  });

  const provA = slots[0]?.effectiveProvider;
  const provAIsDsp = isDspEngineProvider(provA);
  const provAKey = getStrictSourceKey(provA);
  for (const s of slots) {
    const ep = s.effectiveProvider;
    if (provAIsDsp) {
      s.isSameSourceAsA = isDspEngineProvider(ep);
    } else {
      s.isSameSourceAsA = Boolean(provAKey && ep && getStrictSourceKey(ep) === provAKey);
    }
  }

  return { slots, sourcePlan };
}
