import { useCallback, useEffect, useState } from 'react';
import { acousticEngine } from '../audio/acousticEngine';
import { INITIAL_SWITCHES } from '../data/switches';
import type { ScrapeSourceSummary, SwitchProfile } from '../types/switch';
import {
  extractSwitchesForSource, fetchExtendedShard, fetchSnapshotManifest, fetchStaticSnapshot, mergeCatalogEntries, mergeSourcesWithCache,
} from '../utils/catalogHydration';
import { toCdnUrl } from '../utils/cdnUrl';
import { importSoundPackClient } from '../utils/clientPackImporter';
import {
  getAllCachedExtendedSources, getCachedDefaultSnapshot, getCachedImportedPacks,
  putCachedDefaultSnapshot, putCachedExtendedSource, putCachedImportedPacks,
} from '../utils/idbCache';

export function useCatalogSync(onImportedId?: (id: string) => void) {
  const [switches, setSwitches] = useState<SwitchProfile[]>(INITIAL_SWITCHES);
  const [sources, setSources] = useState<ScrapeSourceSummary[]>([]);
  const [snapshotBuiltAt, setSnapshotBuiltAt] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    return acousticEngine.subscribeAnalysis((switchId, patch) => {
      setSwitches((prev) => prev.map((sw) => (sw.id === switchId ? { ...sw, ...patch } : sw)));
    });
  }, []);

  const hydrateFromSnapshot = useCallback(async (noCache = false) => {
    const [cachedSnap, extendedCaches, importedPacks] = await Promise.all([
      getCachedDefaultSnapshot(),
      getAllCachedExtendedSources(),
      getCachedImportedPacks(),
    ]);

    let manifestBuiltAt: string | undefined;
    if (cachedSnap && !noCache) {
      setSwitches(mergeCatalogEntries(cachedSnap.switches, extendedCaches, importedPacks, cachedSnap.forceCurves));
      setSources(mergeSourcesWithCache(cachedSnap.sources, extendedCaches));
      setSnapshotBuiltAt(cachedSnap.builtAt);
      const manifest = await fetchSnapshotManifest();
      manifestBuiltAt = manifest?.builtAt;
      if (manifest && manifest.builtAt === cachedSnap.builtAt) {
        setSyncNotice(null);
        return;
      }
    }

    try {
      const fresh = await fetchStaticSnapshot(noCache, manifestBuiltAt);
      setSwitches(mergeCatalogEntries(fresh.switches, extendedCaches, importedPacks, fresh.forceCurves));
      setSources(mergeSourcesWithCache(fresh.sources, extendedCaches));
      setSnapshotBuiltAt(fresh.builtAt);
      setSyncNotice(null);
      void putCachedDefaultSnapshot({ ...fresh, cachedAt: Date.now() });
    } catch {
      if (cachedSnap) {
        setSwitches(mergeCatalogEntries(cachedSnap.switches, extendedCaches, importedPacks, cachedSnap.forceCurves));
        setSources(mergeSourcesWithCache(cachedSnap.sources, extendedCaches));
        setSnapshotBuiltAt(cachedSnap.builtAt);
        setSyncNotice('Offline mode active — loaded catalog from local IndexedDB cache.');
      } else if (extendedCaches.length > 0 || importedPacks.length > 0) {
        setSwitches(mergeCatalogEntries(INITIAL_SWITCHES, extendedCaches, importedPacks));
        setSyncNotice('Offline mode active — using bundled reference switches and cached packs.');
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    void hydrateFromSnapshot(false).then(() => { if (!active) return; });
    return () => { active = false; };
  }, [hydrateFromSnapshot]);

  const handleScrapeSource = async (sourceId: string, tier?: 'default' | 'extended') => {
    const targetSrc = sources.find((s) => s.id === sourceId);
    if (tier === 'default' || targetSrc?.tier === 'default') {
      await hydrateFromSnapshot(true);
      return;
    }

    const extendedCaches = await getAllCachedExtendedSources();
    const targetIds = tier === 'extended'
      ? sources.filter((s) => s.tier === 'extended').map((s) => s.id)
      : [sourceId];
    const isReSync = tier === 'extended'
      ? sources.filter((s) => s.tier === 'extended').every((s) => s.unlocked)
      : Boolean(targetSrc?.unlocked);
    const allCached = targetIds.length > 0 && targetIds.every((id) => extendedCaches.some((c) => c.sourceId === id));

    if (!isReSync && allCached) {
      await hydrateFromSnapshot(false);
      setSyncNotice(null);
      return;
    }

    const staticLoaded = await Promise.allSettled(
      targetIds.map(async (id) => {
        const shard = await fetchExtendedShard(id, isReSync);
        if (shard.switches.length > 0) {
          await putCachedExtendedSource({ sourceId: id, sourceSummary: shard.sourceSummary, switches: shard.switches, cachedAt: Date.now() });
          return true;
        }
        return false;
      })
    );
    if (staticLoaded.some((r) => r.status === 'fulfilled' && r.value)) {
      await hydrateFromSnapshot(false);
      setSyncNotice(null);
      return;
    }

    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tier ? { tier } : { sourceId }),
      });
      if (!res.ok) throw new Error(`Sync failed (${res.status})`);
      const data = (await res.json()) as { switches?: SwitchProfile[]; sources?: ScrapeSourceSummary[] };
      const returnedSwitches = Array.isArray(data.switches) ? data.switches : [];
      const returnedSources = Array.isArray(data.sources) ? data.sources : sources;

      for (const id of targetIds) {
        const matched = extractSwitchesForSource(returnedSwitches, id);
        const summary = returnedSources.find((s) => s.id === id);
        if (matched.length > 0) {
          await putCachedExtendedSource({ sourceId: id, sourceSummary: summary, switches: matched, cachedAt: Date.now() });
        }
      }
      await hydrateFromSnapshot(false);
      setSyncNotice(null);
    } catch {
      if (allCached) {
        await hydrateFromSnapshot(false);
        setSyncNotice('Offline — restored extended community datasets from IndexedDB cache.');
      } else {
        setSyncNotice('Unable to reach upstream CDN while offline. Previously cached packs remain available.');
      }
    }
  };

  const handleImportPack = async (manifestUrl: string, switchName: string): Promise<string | null> => {
    const cdnManifestUrl = toCdnUrl(manifestUrl);
    try {
      const imported = await importSoundPackClient(cdnManifestUrl, switchName);
      const existingPacks = await getCachedImportedPacks();
      await putCachedImportedPacks([...existingPacks.filter((p) => p.id !== imported.id), imported].slice(-50));
      await hydrateFromSnapshot(false);
      if (onImportedId) onImportedId(imported.id);
      return null;
    } catch (clientErr) {
      try {
        const res = await fetch('/api/scrape/import-pack', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ manifestUrl: cdnManifestUrl, switchName }),
        });
        const data = (await res.json()) as { error?: string; imported?: SwitchProfile };
        if (res.ok && data.imported) {
          const existingPacks = await getCachedImportedPacks();
          await putCachedImportedPacks([...existingPacks.filter((p) => p.id !== data.imported!.id), data.imported].slice(-50));
          await hydrateFromSnapshot(false);
          if (onImportedId) onImportedId(data.imported.id);
          return null;
        }
      } catch {
        // Static deployment without backend falls through to client-side error message
      }
      return clientErr instanceof Error ? clientErr.message : 'Could not import sound pack.';
    }
  };

  return { switches, sources, snapshotBuiltAt, syncNotice, handleScrapeSource, handleImportPack };
}
