import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from '../data/switches';
import type { CompareSlotConfig, CompareState, ModRackState, ProviderSample, SwitchProfile } from '../types/switch';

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
  const fallbackA = switches[0]?.id || '';
  const fallbackB = switches[1]?.id || fallbackA;
  const base: CompareSlotConfig[] = compare.slots && compare.slots.length >= 2
    ? compare.slots.slice(0, MAX_COMPARE_SLOTS)
    : [
        { uid: 'slot-a', switchId: compare.slotAId || fallbackA, providerId: compare.providerAId || '', modsOverride: null },
        { uid: 'slot-b', switchId: compare.slotBId || fallbackB, providerId: compare.providerBId || '', modsOverride: null },
      ];
  return base.map((slot, idx) => ({
    uid: slot.uid || `slot-${idx}`,
    switchId: slot.switchId || (idx === 0 ? fallbackA : fallbackB),
    providerId: slot.providerId || '',
    modsOverride: slot.modsOverride ? { ...DEFAULT_MOD_RACK, ...slot.modsOverride } : null,
  }));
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
  allowPerSlotOverrides: boolean
): ResolvedCompareSlot[] {
  const swA = switches.find((s) => s.id === rawSlots[0]?.switchId) || switches[0];
  const provA = swA.providers.find((p) => p.providerId === rawSlots[0]?.providerId) || swA.providers[0];
  const targetProviderId = provA?.providerId || '';

  return rawSlots.map((slot, idx) => {
    const sw = switches.find((s) => s.id === slot.switchId) || switches[0];
    const shouldLockProvider = idx > 0 && lockSameProvider;
    const effectiveProvider = shouldLockProvider
      ? sw.providers.find((p) => p.providerId === targetProviderId) || sw.providers[0]
      : sw.providers.find((p) => p.providerId === slot.providerId) || sw.providers[0];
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
      isSameSourceAsA: Boolean(provA && effectiveProvider && provA.providerId === effectiveProvider.providerId),
    };
  });
}
