import type { SortOption } from '../components/repo/RepositoryFilterBar';
import type { SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import { computeDerivedRatings } from './switchProfiler';

function getSortScore(sw: SwitchProfile, key: 'overall' | 'smoothness' | 'quietness' | 'speed'): number {
  const r = sw.ratings?.quietness !== undefined ? sw.ratings : computeDerivedRatings(sw);
  if (key === 'overall') return r.overall;
  if (key === 'smoothness') return r.smoothness;
  if (key === 'quietness') return r.quietness ?? 60;
  return r.speed ?? 65;
}

export function filterAndSortSwitches(
  switches: SwitchProfile[],
  query: string,
  typeFilter: SwitchType | 'all',
  soundFilter: SoundProfile | 'all',
  favoritesOnly: boolean,
  favorites: string[],
  sortBy: SortOption
): SwitchProfile[] {
  const q = query.trim().toLowerCase();
  const favSet = favoritesOnly ? new Set(favorites) : null;
  const list = switches.filter((sw) => {
    if (favSet && !favSet.has(sw.id)) return false;
    if (typeFilter !== 'all' && sw.type !== typeFilter) return false;
    if (soundFilter !== 'all' && sw.soundProfile !== soundFilter) return false;
    if (!q) return true;
    return [sw.name, sw.brand, sw.stemMaterial, sw.topHousing, sw.bottomHousing].some((s) => s.toLowerCase().includes(q));
  });
  if (sortBy === 'default') return list;
  return [...list].sort((a, b) => {
    if (sortBy === 'overall' || sortBy === 'smoothness' || sortBy === 'quietness' || sortBy === 'speed') {
      return getSortScore(b, sortBy) - getSortScore(a, sortBy);
    }
    if (sortBy === 'score') return (b.communityScore || 0) - (a.communityScore || 0);
    if (sortBy === 'pitch-low') return a.acousticSignature.fundamentalHz - b.acousticSignature.fundamentalHz;
    if (sortBy === 'weight-light') return a.bottomOutForce - b.bottomOutForce;
    return b.bottomOutForce - a.bottomOutForce;
  });
}

export function findSimilarSwitches(switches: SwitchProfile[], cur: SwitchProfile, limit = 3): SwitchProfile[] {
  return switches
    .filter((s) => s.id !== cur.id)
    .map((s) => ({
      sw: s,
      dist:
        Math.abs(s.acousticSignature.fundamentalHz - cur.acousticSignature.fundamentalHz) / 140 +
        Math.abs(s.acousticSignature.bottomOutHz - cur.acousticSignature.bottomOutHz) / 700 +
        Math.abs(s.acousticSignature.clickPresence - cur.acousticSignature.clickPresence) * 2.5 +
        Math.abs(s.bottomOutForce - cur.bottomOutForce) / 15 +
        (s.type === cur.type ? 0 : 1.4) +
        (s.soundProfile === cur.soundProfile ? -0.6 : 0),
    }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, limit)
    .map((item) => item.sw);
}
