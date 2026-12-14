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

function topPercent(value: number, sortedDesc: number[]): number {
  if (sortedDesc.length <= 1) return 10;
  const idx = sortedDesc.findIndex((v) => v <= value);
  const rank = idx >= 0 ? idx + 1 : sortedDesc.length;
  return Math.max(1, Math.min(99, Math.round((rank / sortedDesc.length) * 100)));
}

export function computeCatalogPercentiles(sw: SwitchProfile, catalog: SwitchProfile[]): CatalogPercentiles {
  const peers = catalog.filter((s) => s.type === sw.type);
  const pool = peers.length >= 6 ? peers : catalog;
  const peerLabel = peers.length >= 6 ? `${sw.type} switches` : 'catalog';

  const ratingsList = pool.map((s) => (s.ratings?.quietness !== undefined ? s.ratings : computeDerivedRatings(s)));
  const r = sw.ratings?.quietness !== undefined ? sw.ratings : computeDerivedRatings(sw);

  const smoothDesc = ratingsList.map((x) => x.smoothness).sort((a, b) => b - a);
  const warmDesc = ratingsList.map((x) => x.warmth).sort((a, b) => b - a);
  const quietDesc = ratingsList.map((x) => x.quietness ?? 60).sort((a, b) => b - a);
  const speedDesc = ratingsList.map((x) => x.speed ?? 65).sort((a, b) => b - a);

  const lighterCount = pool.filter((s) => s.bottomOutForce < sw.bottomOutForce).length;
  const brighterCount = pool.filter((s) => s.acousticSignature.fundamentalHz > sw.acousticSignature.fundamentalHz).length;

  return {
    peerLabel,
    peerCount: pool.length,
    smoothnessTopPct: topPercent(r.smoothness, smoothDesc),
    warmthTopPct: topPercent(r.warmth, warmDesc),
    quietnessTopPct: topPercent(r.quietness ?? 60, quietDesc),
    speedTopPct: topPercent(r.speed ?? 65, speedDesc),
    heavierThanPct: Math.round((lighterCount / Math.max(1, pool.length)) * 100),
    deeperPitchThanPct: Math.round((brighterCount / Math.max(1, pool.length)) * 100),
  };
}
