import type { CompareSlotConfig, CompareState, SwitchProfile } from '../types/switch';
import { rankCommonScrapedProvider } from './switchScraperRank';

export type SameSourceResolution =
  | { mode: 'common-scraped'; providerId: string; providerName: string }
  | { mode: 'dsp-fallback'; providerId: 'switchlab-dsp'; providerName: string }
  | { mode: 'mixed'; reason: 'dsp-rejected' | 'dsp-unavailable' };

export function resolveSameSourceHierarchy(
  slotSwitches: SwitchProfile[],
  rejectDspFallback = false
): SameSourceResolution {
  if (slotSwitches.length === 0) {
    return { mode: 'mixed', reason: 'dsp-unavailable' };
  }

  const firstProviders = slotSwitches[0].providers || [];
  const commonScrapedIds = Array.from(
    new Set(
      firstProviders
        .map((p) => p.providerId)
        .filter((pid) => pid && pid !== 'switchlab-dsp' && slotSwitches.every((sw) => sw.providers.some((p) => p.providerId === pid)))
    )
  );

  if (commonScrapedIds.length > 0) {
    commonScrapedIds.sort((a, b) => rankCommonScrapedProvider(b, slotSwitches) - rankCommonScrapedProvider(a, slotSwitches));
    const winnerId = commonScrapedIds[0];
    const sample = firstProviders.find((p) => p.providerId === winnerId);
    return {
      mode: 'common-scraped',
      providerId: winnerId,
      providerName: sample?.providerName || winnerId,
    };
  }

  if (rejectDspFallback) {
    return { mode: 'mixed', reason: 'dsp-rejected' };
  }

  const allHaveDsp = slotSwitches.every((sw) => sw.providers.some((p) => p.providerId === 'switchlab-dsp'));
  if (allHaveDsp) {
    return {
      mode: 'dsp-fallback',
      providerId: 'switchlab-dsp',
      providerName: 'SwitchLab Physical DSP',
    };
  }

  return { mode: 'mixed', reason: 'dsp-unavailable' };
}

export function pickBestNonDspProviderId(sw: SwitchProfile): string {
  const scraped = sw.providers.find((p) => p.providerId !== 'switchlab-dsp');
  return scraped?.providerId || sw.providers[0]?.providerId || '';
}

export function alignSlotsToSameSource(
  compare: CompareState,
  nextSlots: CompareSlotConfig[],
  switches: SwitchProfile[],
  overrides?: Partial<CompareState>
): CompareSlotConfig[] {
  const lockSame = overrides?.lockSameProvider ?? compare.lockSameProvider;
  if (!lockSame || nextSlots.length === 0) return nextSlots;

  const rejectDsp = overrides?.rejectDspFallback ?? Boolean(compare.rejectDspFallback);
  const slotSwitches = nextSlots.map((slot) => switches.find((s) => s.id === slot.switchId) || switches[0]).filter(Boolean);
  const plan = resolveSameSourceHierarchy(slotSwitches, rejectDsp);

  if (plan.mode === 'common-scraped' || plan.mode === 'dsp-fallback') {
    return nextSlots.map((slot) => ({ ...slot, providerId: plan.providerId }));
  }

  return nextSlots.map((slot, idx) => {
    const sw = slotSwitches[idx] || switches[0];
    const currentNonDsp = slot.providerId && slot.providerId !== 'switchlab-dsp'
      ? sw.providers.some((p) => p.providerId === slot.providerId)
      : false;
    return {
      ...slot,
      providerId: currentNonDsp ? slot.providerId : pickBestNonDspProviderId(sw),
    };
  });
}
