import {
  DEFAULT_REPO_FILTERS,
  type DataSourceFilter,
  type LoudnessBucket,
  type LubeFilterOption,
  type MaterialFamily,
  type PinFilterOption,
  type RepoFilterState,
  type SortOption,
  type TierGradeFilter,
  type TravelBucket,
  type WeightBucket,
} from '../types/filter';
import type { SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import { type CostTierNumber, estimateSwitchCostTier } from './costPredictor.ts';
import {
  COST_TIER_OPTIONS,
  LOUDNESS_OPTIONS,
  LUBE_OPTIONS,
  MATERIAL_OPTIONS,
  PIN_OPTIONS,
  SOUND_OPTIONS,
  SOURCE_OPTIONS,
  TIER_GRADE_OPTIONS,
  TRAVEL_OPTIONS,
  TYPE_OPTIONS,
  WEIGHT_OPTIONS,
} from './filterOptions.ts';
import {
  compareSwitchesBySort,
  getSwitchRating,
  matchesAllDimensions,
  matchesDataSource,
  matchesLoudnessBucket,
  matchesLubeFilter,
  matchesMaterialFamily,
  matchesPinFilter,
  matchesTravelBucket,
  matchesWeightBucket,
} from './switchFilterMatchers.ts';

const SEARCH_HAYSTACK_CACHE = new WeakMap<SwitchProfile, string>();

export function getSearchHaystack(sw: SwitchProfile): string {
  const cached = SEARCH_HAYSTACK_CACHE.get(sw);
  if (cached !== undefined) return cached;
  const text = `${sw.name}\0${sw.brand}\0${sw.stemMaterial}\0${sw.topHousing}\0${sw.bottomHousing}\0${sw.soundProfile}`.toLowerCase();
  SEARCH_HAYSTACK_CACHE.set(sw, text);
  return text;
}

export interface RepoFacetCounts {
  types: Record<SwitchType, number>;
  sounds: Record<SoundProfile, number>;
  costTiers: Record<CostTierNumber, number>;
  pins: Record<PinFilterOption, number>;
  lubes: Record<LubeFilterOption, number>;
  weights: Record<WeightBucket, number>;
  travels: Record<TravelBucket, number>;
  loudness: Record<LoudnessBucket, number>;
  tiers: Record<TierGradeFilter, number>;
  sources: Record<DataSourceFilter, number>;
  materials: Record<MaterialFamily, number>;
  brands: Array<{ brand: string; count: number }>;
}

export function filterAndSortSwitchesAdvanced(
  switches: SwitchProfile[],
  state: RepoFilterState,
  favorites: string[],
  winnerMap?: Map<string, number>,
  winnersOnly = false,
  clusterWinnerIds?: Set<string> | null
): SwitchProfile[] {
  const q = state.query.trim().toLowerCase();
  const favSet = state.favoritesOnly ? new Set(favorites) : null;
  const list = switches.filter((sw) =>
    matchesAllDimensions(sw, state, q, q ? getSearchHaystack(sw) : '', favSet, winnerMap, winnersOnly, clusterWinnerIds)
  );
  if (state.sortBy === 'default') return list;
  return [...list].sort((a, b) => compareSwitchesBySort(a, b, state.sortBy));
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
  return filterAndSortSwitchesAdvanced(
    switches,
    {
      ...DEFAULT_REPO_FILTERS,
      query,
      types: typeFilter === 'all' ? [] : [typeFilter],
      sounds: soundFilter === 'all' ? [] : [soundFilter],
      favoritesOnly,
      sortBy,
    },
    favorites
  );
}

export function computeFacetCounts(
  switches: SwitchProfile[],
  state: RepoFilterState,
  favorites: string[],
  winnerMap?: Map<string, number>,
  winnersOnly = false,
  clusterWinnerIds?: Set<string> | null
): RepoFacetCounts {
  const q = state.query.trim().toLowerCase();
  const favSet = state.favoritesOnly ? new Set(favorites) : null;

  const init = <T extends string | number>(opts: Array<{ id: T }>) =>
    Object.fromEntries(opts.map((o) => [o.id, 0])) as Record<T, number>;

  const counts: RepoFacetCounts = {
    types: init(TYPE_OPTIONS),
    sounds: init(SOUND_OPTIONS),
    costTiers: init(COST_TIER_OPTIONS),
    pins: init(PIN_OPTIONS),
    lubes: init(LUBE_OPTIONS),
    weights: init(WEIGHT_OPTIONS),
    travels: init(TRAVEL_OPTIONS),
    loudness: init(LOUDNESS_OPTIONS),
    tiers: init(TIER_GRADE_OPTIONS),
    sources: init(SOURCE_OPTIONS),
    materials: init(MATERIAL_OPTIONS),
    brands: [],
  };

  const brandMap = new Map<string, number>();

  for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    const hay = q ? getSearchHaystack(sw) : '';
    const ok = (skip?: keyof RepoFilterState) =>
      matchesAllDimensions(sw, state, q, hay, favSet, winnerMap, winnersOnly, clusterWinnerIds, skip);

    if (ok('types')) counts.types[sw.type]++;
    if (ok('sounds')) counts.sounds[sw.soundProfile]++;
    if (ok('costTiers')) counts.costTiers[estimateSwitchCostTier(sw).tier]++;
    if (ok('pins')) {
      for (const p of PIN_OPTIONS) if (matchesPinFilter(sw, p.id)) counts.pins[p.id]++;
    }
    if (ok('lubes')) {
      for (const l of LUBE_OPTIONS) if (matchesLubeFilter(sw, l.id)) counts.lubes[l.id]++;
    }
    if (ok('weights')) {
      for (const w of WEIGHT_OPTIONS) if (matchesWeightBucket(sw, w.id)) counts.weights[w.id]++;
    }
    if (ok('travels')) {
      for (const t of TRAVEL_OPTIONS) if (matchesTravelBucket(sw, t.id)) counts.travels[t.id]++;
    }
    if (ok('loudness')) {
      for (const d of LOUDNESS_OPTIONS) if (matchesLoudnessBucket(sw, d.id)) counts.loudness[d.id]++;
    }
    if (ok('tiers')) {
      const grade = getSwitchRating(sw).tierGrade ?? 'B';
      counts.tiers[grade]++;
    }
    if (ok('sources')) {
      for (const s of SOURCE_OPTIONS) if (matchesDataSource(sw, s.id)) counts.sources[s.id]++;
    }
    if (ok('materials')) {
      for (const m of MATERIAL_OPTIONS) if (matchesMaterialFamily(sw, m.id)) counts.materials[m.id]++;
    }
    if (ok('brands')) {
      const b = sw.brand || 'Unknown';
      brandMap.set(b, (brandMap.get(b) ?? 0) + 1);
    }
  }

  counts.brands = Array.from(brandMap.entries())
    .map(([brand, count]) => ({ brand, count }))
    .sort((a, b) => {
      if (a.brand === 'Unknown') return 1;
      if (b.brand === 'Unknown') return -1;
      return b.count - a.count || a.brand.localeCompare(b.brand);
    });

  return counts;
}

const SIMILAR_CACHE = new WeakMap<SwitchProfile[], Map<string, SwitchProfile[]>>();

export function findSimilarSwitches(switches: SwitchProfile[], cur: SwitchProfile, limit = 3): SwitchProfile[] {
  let byId = SIMILAR_CACHE.get(switches);
  if (!byId) {
    byId = new Map();
    SIMILAR_CACHE.set(switches, byId);
  }
  const cacheKey = `${cur.id}:${limit}`;
  const cached = byId.get(cacheKey);
  if (cached) return cached;

  const scored: Array<{ sw: SwitchProfile; dist: number }> = [];
  for (let i = 0; i < switches.length; i++) {
    const s = switches[i];
    if (s.id === cur.id) continue;
    const dist =
      Math.abs(s.acousticSignature.fundamentalHz - cur.acousticSignature.fundamentalHz) / 140 +
      Math.abs(s.acousticSignature.bottomOutHz - cur.acousticSignature.bottomOutHz) / 700 +
      Math.abs(s.acousticSignature.clickPresence - cur.acousticSignature.clickPresence) * 2.5 +
      Math.abs(s.bottomOutForce - cur.bottomOutForce) / 15 +
      (s.type === cur.type ? 0 : 1.4) +
      (s.soundProfile === cur.soundProfile ? -0.6 : 0);
    scored.push({ sw: s, dist });
  }
  scored.sort((a, b) => a.dist - b.dist);
  const result = scored.slice(0, limit).map((item) => item.sw);
  byId.set(cacheKey, result);
  return result;
}
