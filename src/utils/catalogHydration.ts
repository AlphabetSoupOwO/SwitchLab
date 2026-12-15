import { INITIAL_SWITCHES } from '../data/switches';
import { generateForceCurve } from '../data/switchHelpers';
import type { ForceCurvePoint, ProviderSample, ScrapeSourceSummary, SwitchProfile } from '../types/switch';
import { toCdnUrl, unwrapProxyToCdnUrl } from './cdnUrl';
import type { CachedExtendedSource } from './idbCache';
import { computeDerivedRatings } from './switchProfiler';

export async function fetchSnapshotManifest(): Promise<{ builtAt: string; totalCount?: number } | null> {
  try {
    const res = await fetch('/data/manifest.json');
    if (!res.ok) return null;
    const json = (await res.json()) as { builtAt?: string; totalCount?: number };
    return typeof json?.builtAt === 'string' ? { builtAt: json.builtAt, totalCount: json.totalCount } : null;
  } catch {
    return null;
  }
}

export async function fetchStaticSnapshot(noCache = false) {
  const opts: RequestInit = noCache ? { cache: 'no-cache' } : {};
  const [swRes, fcRes] = await Promise.all([
    fetch('/data/default-switches.json', opts),
    fetch('/data/force-curves.json', opts).catch(() => null),
  ]);
  if (!swRes.ok) throw new Error(`Static snapshot HTTP ${swRes.status}`);
  const swJson = (await swRes.json()) as { builtAt?: string; switches?: SwitchProfile[]; sources?: ScrapeSourceSummary[] };
  const fcJson = fcRes && fcRes.ok ? ((await fcRes.json()) as { curves?: Record<string, ForceCurvePoint[]> }) : null;
  return {
    builtAt: swJson.builtAt || new Date().toISOString(),
    switches: Array.isArray(swJson.switches) && swJson.switches.length > 0 ? swJson.switches : INITIAL_SWITCHES,
    sources: Array.isArray(swJson.sources) ? swJson.sources : [],
    forceCurves: fcJson?.curves,
  };
}

export async function fetchExtendedShard(
  sourceId: string,
  noCache = false
): Promise<{ sourceSummary?: ScrapeSourceSummary; switches: SwitchProfile[] }> {
  const opts: RequestInit = noCache ? { cache: 'no-cache' } : {};
  const res = await fetch(`/data/extended/${encodeURIComponent(sourceId)}.json`, opts);
  if (!res.ok) throw new Error(`Extended shard HTTP ${res.status}`);
  const json = (await res.json()) as { sourceSummary?: ScrapeSourceSummary; switches?: SwitchProfile[] };
  return {
    sourceSummary: json.sourceSummary,
    switches: Array.isArray(json.switches) ? json.switches : [],
  };
}

function normalizeSwitchProviders(providers: ProviderSample[]): ProviderSample[] {
  return providers.map((p) => ({
    ...p,
    audioUrl: p.audioUrl ? unwrapProxyToCdnUrl(p.audioUrl) : undefined,
    upAudioUrl: p.upAudioUrl ? unwrapProxyToCdnUrl(p.upAudioUrl) : undefined,
    sourceUrl: toCdnUrl(p.sourceUrl),
  }));
}

export function hydrateSwitchCurves(
  switches: SwitchProfile[],
  forceCurves?: Record<string, ForceCurvePoint[]>
): SwitchProfile[] {
  return switches.map((sw) => {
    const curve = forceCurves?.[sw.id];
    const resolvedCurve =
      curve && curve.length >= 5
        ? curve
        : sw.forceCurve && sw.forceCurve.length >= 5
          ? sw.forceCurve
          : generateForceCurve(sw.type, sw.actuationForce, sw.bottomOutForce, sw.preTravel, sw.totalTravel);
    const hydrated: SwitchProfile = {
      ...sw,
      forceCurve: resolvedCurve,
      providers: normalizeSwitchProviders(sw.providers),
    };
    const needsRatingUpgrade = !hydrated.ratings || hydrated.ratings.quietness === undefined || hydrated.ratings.tierGrade === undefined;
    return needsRatingUpgrade
      ? { ...hydrated, ratings: computeDerivedRatings(hydrated, hydrated.ratings?.source, hydrated.ratings?.basisNote) }
      : hydrated;
  });
}

export function mergeCatalogEntries(
  baseSwitches: SwitchProfile[],
  extendedCaches: CachedExtendedSource[],
  importedPacks: SwitchProfile[],
  forceCurves?: Record<string, ForceCurvePoint[]>
): SwitchProfile[] {
  const map = new Map<string, SwitchProfile>();
  for (const sw of hydrateSwitchCurves(baseSwitches, forceCurves)) {
    map.set(sw.id, sw);
  }
  for (const ext of extendedCaches) {
    for (const sw of hydrateSwitchCurves(ext.switches, forceCurves)) {
      const existing = map.get(sw.id);
      if (!existing) {
        map.set(sw.id, sw);
        continue;
      }
      const mergedProviders = [...existing.providers];
      for (const prov of sw.providers) {
        if (!mergedProviders.some((p) => p.providerId === prov.providerId)) {
          mergedProviders.push(prov);
        }
      }
      map.set(sw.id, {
        ...existing,
        providers: mergedProviders,
        forceCurve: sw.scrapedMetadata?.csvPointCount && existing.sourceOrigin !== 'curated' ? sw.forceCurve : existing.forceCurve,
        audioAnalyzed: existing.audioAnalyzed || sw.audioAnalyzed,
        acousticSignature: sw.audioAnalyzed ? sw.acousticSignature : existing.acousticSignature,
        acousticTelemetry: sw.acousticTelemetry ?? existing.acousticTelemetry,
      });
    }
  }
  for (const imp of hydrateSwitchCurves(importedPacks, forceCurves)) {
    map.set(imp.id, imp);
  }
  return Array.from(map.values());
}

export function mergeSourcesWithCache(
  baseSources: ScrapeSourceSummary[],
  extendedCaches: CachedExtendedSource[]
): ScrapeSourceSummary[] {
  const cacheById = new Map(extendedCaches.map((e) => [e.sourceId, e]));
  return baseSources.map((src) => {
    const cached = cacheById.get(src.id);
    if (!cached) return src;
    return {
      ...src,
      ...(cached.sourceSummary || {}),
      unlocked: true,
      status: 'synced',
      itemsCount: cached.sourceSummary?.itemsCount || cached.switches.length,
      lastSyncedAt: cached.sourceSummary?.lastSyncedAt || new Date(cached.cachedAt).toISOString(),
    };
  });
}

export function extractSwitchesForSource(switches: SwitchProfile[], sourceId: string): SwitchProfile[] {
  return switches.filter((sw) =>
    sw.scrapedMetadata?.sourceRepos?.some((repo) => repo.sourceId === sourceId)
  );
}
