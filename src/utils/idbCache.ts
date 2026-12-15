import type { ForceCurvePoint, ScrapeSourceSummary, SwitchProfile } from '../types/switch';

const DB_NAME = 'switchlab_cache_v1';
const DB_VERSION = 1;
const STORE_DATASETS = 'datasets';
const STORE_AUDIO = 'audioBuffers';

export interface CachedDefaultSnapshot {
  builtAt: string;
  switches: SwitchProfile[];
  sources: ScrapeSourceSummary[];
  forceCurves?: Record<string, ForceCurvePoint[]>;
  cachedAt: number;
}

export interface CachedExtendedSource {
  sourceId: string;
  sourceSummary?: ScrapeSourceSummary;
  switches: SwitchProfile[];
  cachedAt: number;
}

interface CachedAudioEntry {
  url: string;
  bytes: ArrayBuffer;
  cachedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_DATASETS)) db.createObjectStore(STORE_DATASETS);
        if (!db.objectStoreNames.contains(STORE_AUDIO)) db.createObjectStore(STORE_AUDIO, { keyPath: 'url' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut(storeName: string, value: unknown, key?: IDBValidKey): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      if (key !== undefined) store.put(value, key);
      else store.put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedDefaultSnapshot(): Promise<CachedDefaultSnapshot | null> {
  return idbGet<CachedDefaultSnapshot>(STORE_DATASETS, 'default-snapshot');
}

export async function putCachedDefaultSnapshot(snapshot: CachedDefaultSnapshot): Promise<void> {
  return idbPut(STORE_DATASETS, snapshot, 'default-snapshot');
}

export async function getCachedExtendedSource(sourceId: string): Promise<CachedExtendedSource | null> {
  return idbGet<CachedExtendedSource>(STORE_DATASETS, `extended-source:${sourceId}`);
}

export async function putCachedExtendedSource(entry: CachedExtendedSource): Promise<void> {
  return idbPut(STORE_DATASETS, entry, `extended-source:${entry.sourceId}`);
}

export async function getAllCachedExtendedSources(): Promise<CachedExtendedSource[]> {
  const db = await openCacheDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_DATASETS, 'readonly');
      const store = tx.objectStore(STORE_DATASETS);
      const out: CachedExtendedSource[] = [];
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) { resolve(out); return; }
        if (typeof cursor.key === 'string' && cursor.key.startsWith('extended-source:')) {
          out.push(cursor.value as CachedExtendedSource);
        }
        cursor.continue();
      };
      req.onerror = () => resolve(out);
    } catch {
      resolve([]);
    }
  });
}

export async function getCachedImportedPacks(): Promise<SwitchProfile[]> {
  return (await idbGet<SwitchProfile[]>(STORE_DATASETS, 'imported-packs')) || [];
}

export async function putCachedImportedPacks(packs: SwitchProfile[]): Promise<void> {
  return idbPut(STORE_DATASETS, packs, 'imported-packs');
}

const MAX_CACHED_AUDIO_ENTRIES = 80;

export async function getCachedAudioBytes(url: string): Promise<ArrayBuffer | null> {
  const entry = await idbGet<CachedAudioEntry>(STORE_AUDIO, url);
  return entry?.bytes ?? null;
}

export async function putCachedAudioBytes(url: string, bytes: ArrayBuffer): Promise<void> {
  await idbPut(STORE_AUDIO, { url, bytes, cachedAt: Date.now() } satisfies CachedAudioEntry);
  const db = await openCacheDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_AUDIO, 'readwrite');
    const store = tx.objectStore(STORE_AUDIO);
    const items: Array<{ url: string; cachedAt: number }> = [];
    const cursorReq = store.openCursor();
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (!cursor) {
        if (items.length > MAX_CACHED_AUDIO_ENTRIES) {
          items.sort((a, b) => a.cachedAt - b.cachedAt);
          const toDelete = items.slice(0, items.length - MAX_CACHED_AUDIO_ENTRIES);
          for (const item of toDelete) store.delete(item.url);
        }
        return;
      }
      const val = cursor.value as CachedAudioEntry;
      items.push({ url: val.url, cachedAt: val.cachedAt || 0 });
      cursor.continue();
    };
  } catch {
    // ignore cleanup failure
  }
}
