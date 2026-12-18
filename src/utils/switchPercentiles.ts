import type { SwitchProfile } from '../types/switch';
import { computeDerivedRatings } from './switchProfiler';

export interface CatalogPercentiles {
  peerLabel: string;
  peerCount: number;
  smoothnessTopPct: number;
  warmthTopPct: number;
  quietnessTopPct: number;
  speedTopPct: number;
  heavierThanPct: number;
  deeperPitchThanPct: number;
}

interface CachedPercentilePool {
  peerLabel: string;
  peerCount: number;
  smoothDesc: number[];
  warmDesc: number[];
  quietDesc: number[];
  speedDesc: number[];
  forceAsc: number[];
  hzDesc: number[];
}

const POOL_CACHE = new WeakMap<SwitchProfile[], Map<string, CachedPercentilePool>>();

function getOrBuildPool(sw: SwitchProfile, catalog: SwitchProfile[]): CachedPercentilePool {
  let byKey = POOL_CACHE.get(catalog);
  if (!byKey) {
    byKey = new Map();
    POOL_CACHE.set(catalog, byKey);
  }
  const peers = catalog.filter((s) => s.type === sw.type);
  const usePeers = peers.length >= 6;
  const key = usePeers ? sw.type : '__all__';
  const existing = byKey.get(key);
  if (existing) return existing;

  const pool = usePeers ? peers : catalog;
  const peerLabel = usePeers ? `${sw.type} switches` : 'catalog';
  const smoothDesc = new Array<number>(pool.length);
  const warmDesc = new Array<number>(pool.length);
  const quietDesc = new Array<number>(pool.length);
  const speedDesc = new Array<number>(pool.length);
  const forceAsc = new Array<number>(pool.length);
  const hzDesc = new Array<number>(pool.length);

  for (let i = 0; i < pool.length; i++) {
    const s = pool[i];
    const r = s.ratings?.quietness !== undefined ? s.ratings : computeDerivedRatings(s);
    smoothDesc[i] = r.smoothness;
    warmDesc[i] = r.warmth;
    quietDesc[i] = r.quietness ?? 60;
    speedDesc[i] = r.speed ?? 65;
    forceAsc[i] = s.bottomOutForce;
    hzDesc[i] = s.acousticSignature.fundamentalHz;
  }

  smoothDesc.sort((a, b) => b - a);
  warmDesc.sort((a, b) => b - a);
  quietDesc.sort((a, b) => b - a);
  speedDesc.sort((a, b) => b - a);
  forceAsc.sort((a, b) => a - b);
  hzDesc.sort((a, b) => b - a);

  const built: CachedPercentilePool = {
    peerLabel,
    peerCount: pool.length,
    smoothDesc,
    warmDesc,
    quietDesc,
    speedDesc,
    forceAsc,
    hzDesc,
  };
  byKey.set(key, built);
  return built;
}

function topPercent(value: number, sortedDesc: number[]): number {
  const n = sortedDesc.length;
  if (n <= 1) return 10;
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedDesc[mid] > value) lo = mid + 1;
    else hi = mid;
  }
  let end = lo;
  while (end < n && sortedDesc[end] === value) end++;
  const ties = end - lo;
  const midRank = lo + ties * 0.5;
  return Math.max(1, Math.min(99, Math.round((midRank / n) * 100)));
}

function midRankAscPct(value: number, sortedAsc: number[]): number {
  const n = sortedAsc.length;
  if (n <= 1) return 50;
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedAsc[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  let end = lo;
  while (end < n && sortedAsc[end] === value) end++;
  const ties = end - lo;
  return Math.round(((lo + ties * 0.5) / n) * 100);
}

function midRankDescPct(value: number, sortedDesc: number[]): number {
  const n = sortedDesc.length;
  if (n <= 1) return 50;
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sortedDesc[mid] > value) lo = mid + 1;
    else hi = mid;
  }
  let end = lo;
  while (end < n && sortedDesc[end] === value) end++;
  const ties = end - lo;
  return Math.round(((lo + ties * 0.5) / n) * 100);
}

export function computeCatalogPercentiles(sw: SwitchProfile, catalog: SwitchProfile[]): CatalogPercentiles {
  const pool = getOrBuildPool(sw, catalog);
  const r = sw.ratings?.quietness !== undefined ? sw.ratings : computeDerivedRatings(sw);

  return {
    peerLabel: pool.peerLabel,
    peerCount: pool.peerCount,
    smoothnessTopPct: topPercent(r.smoothness, pool.smoothDesc),
    warmthTopPct: topPercent(r.warmth, pool.warmDesc),
    quietnessTopPct: topPercent(r.quietness ?? 60, pool.quietDesc),
    speedTopPct: topPercent(r.speed ?? 65, pool.speedDesc),
    heavierThanPct: midRankAscPct(sw.bottomOutForce, pool.forceAsc),
    deeperPitchThanPct: midRankDescPct(sw.acousticSignature.fundamentalHz, pool.hzDesc),
  };
}
