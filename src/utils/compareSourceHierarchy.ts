import type { CompareSlotConfig, CompareState, ProviderSample, SwitchProfile } from '../types/switch';
import { isQuarantinedSwitch } from './switchQuarantine';
import { rankCommonScrapedProvider } from './switchScraperRank';

export type SameSourceResolution =
  | { mode: 'common-scraped'; providerId: string; providerName: string; strictKey?: string }
  | { mode: 'dsp-fallback'; providerId: 'switchlab-dsp'; providerName: string; reason?: 'no-common-source' | 'quarantined-override' }
  | { mode: 'mixed'; reason: 'dsp-rejected' | 'dsp-unavailable' };

export interface SourceParitySummary {
  kind:
    | 'empty'
    | 'all-dsp'
    | 'matched-audio'
    | 'matched-spec'
    | 'partial-spec'
    | 'mixed-spec'
    | 'partial-audio'
    | 'mixed-audio';
  dominantName: string;
  dominantCount: number;
  totalCount: number;
  distinctCount: number;
  isExactMatch: boolean;
  isAllDspPlayback: boolean;
}

export function isDspEngineProvider(provider?: ProviderSample | null): boolean {
  return !provider || provider.providerId === 'switchlab-dsp';
}

export function getStrictSourceKey(provider?: ProviderSample | null): string {
  if (!provider || isDspEngineProvider(provider)) return '';
  const name = (provider.providerName || provider.providerId || '').trim();
  if (provider.audioUrl) {
    const wavMode = provider.upAudioUrl ? 'dual-wav' : 'single-wav';
    const tier = provider.providerId === 'keybumps-studio' ? 'curated-audio' : 'scraped-audio';
    return `${tier}:${wavMode}:${provider.providerId}::${name}`;
  }
  const tier = provider.providerId === 'keybumps-studio' ? 'curated-spec' : 'scraped-spec';
  return `${tier}:no-wav:${provider.providerId}::${name}`;
}

export function findMatchingProvider(sw: SwitchProfile, target?: ProviderSample | null): ProviderSample | undefined {
  const key = getStrictSourceKey(target);
  if (!key) return undefined;
  return sw.providers.find((p) => getStrictSourceKey(p) === key);
}

export function isProviderDifferentFromTarget(
  candidate: ProviderSample,
  target?: ProviderSample | null
): boolean {
  if (isDspEngineProvider(candidate) || isDspEngineProvider(target)) return false;
  return getStrictSourceKey(candidate) !== getStrictSourceKey(target);
}

export function summarizeCompareSourceParity(
  slots: Array<{ effectiveProvider?: ProviderSample }>
): SourceParitySummary {
  const totalCount = slots.length;
  if (totalCount === 0) {
    return { kind: 'empty', dominantName: '', dominantCount: 0, totalCount: 0, distinctCount: 0, isExactMatch: false, isAllDspPlayback: true };
  }

  let dspCount = 0;
  let audioCount = 0;
  let specCount = 0;
  const audioGroups = new Map<string, { name: string; count: number }>();
  const specGroups = new Map<string, { name: string; count: number }>();

  for (const { effectiveProvider: ep } of slots) {
    if (isDspEngineProvider(ep)) {
      dspCount += 1;
      continue;
    }
    const name = ep!.providerName || ep!.providerId || 'Curated Ref';
    const key = getStrictSourceKey(ep);
    if (ep!.audioUrl) {
      audioCount += 1;
      const cur = audioGroups.get(key);
      if (cur) cur.count += 1;
      else audioGroups.set(key, { name, count: 1 });
    } else {
      specCount += 1;
      const cur = specGroups.get(key);
      if (cur) cur.count += 1;
      else specGroups.set(key, { name, count: 1 });
    }
  }

  const pickTop = (map: Map<string, { name: string; count: number }>) => {
    let top = { name: '', count: 0 };
    for (const entry of map.values()) {
      if (entry.count > top.count) top = entry;
    }
    return top;
  };

  if (dspCount === totalCount) {
    return {
      kind: 'all-dsp',
      dominantName: 'SwitchLab Physical DSP',
      dominantCount: totalCount,
      totalCount,
      distinctCount: 1,
      isExactMatch: true,
      isAllDspPlayback: true,
    };
  }

  if (audioCount === 0) {
    const top = pickTop(specGroups);
    const distinctCount = specGroups.size + (dspCount > 0 ? 1 : 0);
    if (specCount === totalCount && specGroups.size === 1) {
      return {
        kind: 'matched-spec',
        dominantName: top.name,
        dominantCount: top.count,
        totalCount,
        distinctCount: 1,
        isExactMatch: true,
        isAllDspPlayback: true,
      };
    }
    if (top.count > totalCount / 2) {
      return {
        kind: 'partial-spec',
        dominantName: top.name,
        dominantCount: top.count,
        totalCount,
        distinctCount,
        isExactMatch: false,
        isAllDspPlayback: true,
      };
    }
    return {
      kind: 'mixed-spec',
      dominantName: top.name,
      dominantCount: top.count,
      totalCount,
      distinctCount,
      isExactMatch: false,
      isAllDspPlayback: true,
    };
  }

  const topAudio = pickTop(audioGroups);
  const distinctCount = audioGroups.size + specGroups.size + (dspCount > 0 ? 1 : 0);
  if (audioCount === totalCount && audioGroups.size === 1) {
    return {
      kind: 'matched-audio',
      dominantName: topAudio.name,
      dominantCount: topAudio.count,
      totalCount,
      distinctCount: 1,
      isExactMatch: true,
      isAllDspPlayback: false,
    };
  }
  if (topAudio.count > totalCount / 2) {
    return {
      kind: 'partial-audio',
      dominantName: topAudio.name,
      dominantCount: topAudio.count,
      totalCount,
      distinctCount,
      isExactMatch: false,
      isAllDspPlayback: false,
    };
  }
  return {
    kind: 'mixed-audio',
    dominantName: topAudio.name,
    dominantCount: topAudio.count,
    totalCount,
    distinctCount,
    isExactMatch: false,
    isAllDspPlayback: false,
  };
}

export function resolveSameSourceHierarchy(
  slotSwitches: SwitchProfile[],
  rejectDspFallback = false,
  fullCatalog?: SwitchProfile[]
): SameSourceResolution {
  if (slotSwitches.length === 0) {
    return { mode: 'mixed', reason: 'dsp-unavailable' };
  }

  const allHaveDsp = slotSwitches.every((sw) => sw.providers.some((p) => p.providerId === 'switchlab-dsp'));
  const hasQuarantined = slotSwitches.some((sw) => isQuarantinedSwitch(sw, fullCatalog));
  if (hasQuarantined && !rejectDspFallback && allHaveDsp) {
    return {
      mode: 'dsp-fallback',
      providerId: 'switchlab-dsp',
      providerName: 'SwitchLab Physical DSP',
      reason: 'quarantined-override',
    };
  }

  const firstProviders = slotSwitches[0].providers || [];
  const candidateMap = new Map<string, ProviderSample>();
  for (const p of firstProviders) {
    const key = getStrictSourceKey(p);
    if (!key || candidateMap.has(key)) continue;
    // Strict Same Source: every active slot must match providerId, audioUrl presence, and (for spec refs) archive name.
    if (slotSwitches.every((sw) => Boolean(findMatchingProvider(sw, p)))) {
      candidateMap.set(key, p);
    }
  }
  const candidates = Array.from(candidateMap.values());
  const audioMatched = candidates.filter((p) => p.providerId !== 'keybumps-studio' && Boolean(p.audioUrl));
  const pool = audioMatched.length > 0 ? audioMatched : candidates;

  if (pool.length > 0) {
    pool.sort((a, b) => rankCommonScrapedProvider(b.providerId, slotSwitches) - rankCommonScrapedProvider(a.providerId, slotSwitches));
    const winner = pool[0];
    return {
      mode: 'common-scraped',
      providerId: winner.providerId,
      providerName: winner.providerName || winner.providerId,
      strictKey: getStrictSourceKey(winner),
    };
  }

  if (rejectDspFallback) {
    return { mode: 'mixed', reason: 'dsp-rejected' };
  }

  if (allHaveDsp) {
    return {
      mode: 'dsp-fallback',
      providerId: 'switchlab-dsp',
      providerName: 'SwitchLab Physical DSP',
      reason: 'no-common-source',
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
  const plan = resolveSameSourceHierarchy(slotSwitches, rejectDsp, switches);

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
