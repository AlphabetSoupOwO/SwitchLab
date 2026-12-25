import type {
  DataSourceFilter,
  LubeFilterOption,
  MaterialFamily,
  PinFilterOption,
  RepoFilterState,
  SortOption,
  TravelBucket,
  LoudnessBucket,
  WeightBucket,
} from '../types/filter';
import type { SwitchProfile } from '../types/switch';
import { estimateSwitchCostTier } from './costPredictor.ts';
import { estimateSwitchDba } from './switchDescription.ts';
import { computeDerivedRatings } from './switchProfiler.ts';

export function getSwitchPinsList(sw: SwitchProfile): Array<'3-pin' | '5-pin'> {
  const merged = sw.mergedVariants?.mountPins;
  if (merged && merged.length > 0) return merged;
  return sw.mountPins ? [sw.mountPins] : [];
}

export function matchesPinFilter(sw: SwitchProfile, pin: PinFilterOption): boolean {
  const list = getSwitchPinsList(sw);
  if (pin === 'both') return list.includes('3-pin') && list.includes('5-pin');
  return list.includes(pin);
}

export function matchesLubeFilter(sw: SwitchProfile, lube: LubeFilterOption): boolean {
  const opts = sw.mergedVariants?.factoryLubedOptions;
  const hasDry = opts ? opts.includes(false) : !sw.factoryLubed;
  const hasLubed = opts ? opts.includes(true) : Boolean(sw.factoryLubed);
  if (lube === 'both') return hasDry && hasLubed;
  if (lube === 'lubed') return hasLubed;
  return hasDry;
}

export function matchesWeightBucket(sw: SwitchProfile, bucket: WeightBucket): boolean {
  const w = sw.bottomOutForce;
  if (bucket === 'feather') return w <= 50;
  if (bucket === 'light') return w >= 51 && w <= 58;
  if (bucket === 'mid') return w >= 59 && w <= 65;
  if (bucket === 'firm') return w >= 66 && w <= 74;
  return w >= 75;
}

export function matchesTravelBucket(sw: SwitchProfile, bucket: TravelBucket): boolean {
  const t = sw.totalTravel;
  if (bucket === 'short') return t <= 3.65;
  if (bucket === 'standard') return t > 3.65 && t <= 4.05;
  return t > 4.05;
}

export function matchesLoudnessBucket(sw: SwitchProfile, bucket: LoudnessBucket): boolean {
  const dba = estimateSwitchDba(sw);
  if (bucket === 'quiet') return dba <= 44;
  if (bucket === 'moderate') return dba >= 45 && dba <= 54;
  if (bucket === 'lively') return dba >= 55 && dba <= 62;
  return dba >= 63;
}

export function matchesDataSource(sw: SwitchProfile, src: DataSourceFilter): boolean {
  if (src === 'curated') return sw.sourceOrigin === 'curated';
  if (src === 'csv-measured') return sw.scrapedMetadata?.csvSourceFormat === 'csv-measured';
  if (src === 'scorecard') return Boolean(sw.scrapedMetadata?.scorecardBreakdown?.length);
  if (src === 'audio-wav') return Boolean(sw.audioAnalyzed);
  return sw.sourceOrigin === 'scraped-switchdb';
}

const MATERIAL_CACHE = new WeakMap<SwitchProfile, string>();

function getMaterialHaystack(sw: SwitchProfile): string {
  const cached = MATERIAL_CACHE.get(sw);
  if (cached !== undefined) return cached;
  const parts = [sw.stemMaterial, sw.topHousing, sw.bottomHousing]
    .filter((m) => m && !/^(unspecified|unknown|n\/a|-)$/i.test(m.trim()))
    .join(' ')
    .toLowerCase();
  MATERIAL_CACHE.set(sw, parts);
  return parts;
}

export function matchesMaterialFamily(sw: SwitchProfile, family: MaterialFamily): boolean {
  const m = getMaterialHaystack(sw);
  if (!m) return false;
  if (family === 'pom') return /\bpom\b/.test(m);
  if (family === 'nylon') return /nylon|pa66|pa12/.test(m);
  if (family === 'pc') return /\bpc\b|polycarbonate/.test(m);
  if (family === 'uhmwpe') return /uhmwpe|\bupe\b|\bly\b/.test(m);
  if (family === 'ink') return /\bink\b/.test(m);
  return /milky/.test(m);
}

export function getSwitchRating(sw: SwitchProfile) {
  return sw.ratings?.quietness !== undefined && sw.ratings?.tierGrade !== undefined
    ? sw.ratings
    : computeDerivedRatings(sw);
}

export function getPinSortRank(sw: SwitchProfile, mode: 'pins-3' | 'pins-5'): number {
  const list = getSwitchPinsList(sw);
  const has3 = list.includes('3-pin');
  const has5 = list.includes('5-pin');
  if (mode === 'pins-3') return has3 && !has5 ? 0 : has3 && has5 ? 1 : has5 ? 2 : 3;
  return has5 && !has3 ? 0 : has3 && has5 ? 1 : has3 ? 2 : 3;
}

export function matchesAllDimensions(
  sw: SwitchProfile,
  state: RepoFilterState,
  queryLower: string,
  haystack: string,
  favSet: Set<string> | null,
  winnerMap?: Map<string, number>,
  winnersOnly = false,
  clusterWinnerIds?: Set<string> | null,
  skipKey?: keyof RepoFilterState
): boolean {
  if (favSet && !favSet.has(sw.id)) return false;
  if (winnersOnly && (winnerMap?.get(sw.id) ?? 0) <= 0) return false;
  if (clusterWinnerIds && !clusterWinnerIds.has(sw.id)) return false;
  if (skipKey !== 'types' && state.types.length > 0 && !state.types.includes(sw.type)) return false;
  if (skipKey !== 'sounds' && state.sounds.length > 0 && !state.sounds.includes(sw.soundProfile)) return false;
  if (skipKey !== 'costTiers' && state.costTiers.length > 0 && !state.costTiers.includes(estimateSwitchCostTier(sw).tier)) return false;
  if (skipKey !== 'pins' && state.pins.length > 0 && !state.pins.some((p) => matchesPinFilter(sw, p))) return false;
  if (skipKey !== 'lubes' && state.lubes.length > 0 && !state.lubes.some((l) => matchesLubeFilter(sw, l))) return false;
  if (skipKey !== 'weights' && state.weights.length > 0 && !state.weights.some((w) => matchesWeightBucket(sw, w))) return false;
  if (skipKey !== 'travels' && state.travels.length > 0 && !state.travels.some((t) => matchesTravelBucket(sw, t))) return false;
  if (skipKey !== 'loudness' && state.loudness.length > 0 && !state.loudness.some((d) => matchesLoudnessBucket(sw, d))) return false;
  if (skipKey !== 'tiers' && state.tiers.length > 0) {
    const grade = getSwitchRating(sw).tierGrade ?? 'B';
    if (!state.tiers.includes(grade)) return false;
  }
  if (skipKey !== 'sources' && state.sources.length > 0 && !state.sources.some((s) => matchesDataSource(sw, s))) return false;
  if (skipKey !== 'materials' && state.materials.length > 0 && !state.materials.some((m) => matchesMaterialFamily(sw, m))) return false;
  if (skipKey !== 'brands' && state.brands.length > 0 && !state.brands.includes(sw.brand || 'Unknown')) return false;
  if (queryLower && !haystack.includes(queryLower)) return false;
  return true;
}

export function compareSwitchesBySort(a: SwitchProfile, b: SwitchProfile, sortBy: SortOption): number {
  let diff = 0;
  if (sortBy === 'overall') diff = getSwitchRating(b).overall - getSwitchRating(a).overall;
  else if (sortBy === 'smoothness') diff = getSwitchRating(b).smoothness - getSwitchRating(a).smoothness;
  else if (sortBy === 'speed') diff = (getSwitchRating(b).speed ?? 65) - (getSwitchRating(a).speed ?? 65);
  else if (sortBy === 'score') diff = (b.communityScore || 0) - (a.communityScore || 0);
  else if (sortBy === 'cost-low') {
    diff = estimateSwitchCostTier(a).tier - estimateSwitchCostTier(b).tier || (a.pricePerSwitchUsd ?? 99) - (b.pricePerSwitchUsd ?? 99);
  } else if (sortBy === 'cost-high') {
    diff = estimateSwitchCostTier(b).tier - estimateSwitchCostTier(a).tier || (b.pricePerSwitchUsd ?? 0) - (a.pricePerSwitchUsd ?? 0);
  } else if (sortBy === 'pins-3') diff = getPinSortRank(a, 'pins-3') - getPinSortRank(b, 'pins-3');
  else if (sortBy === 'pins-5') diff = getPinSortRank(a, 'pins-5') - getPinSortRank(b, 'pins-5');
  else if (sortBy === 'pitch-low') diff = a.acousticSignature.fundamentalHz - b.acousticSignature.fundamentalHz;
  else if (sortBy === 'pitch-high') diff = b.acousticSignature.fundamentalHz - a.acousticSignature.fundamentalHz;
  else if (sortBy === 'loudness-low') diff = estimateSwitchDba(a) - estimateSwitchDba(b);
  else if (sortBy === 'loudness-high') diff = estimateSwitchDba(b) - estimateSwitchDba(a);
  else if (sortBy === 'weight-light') diff = a.bottomOutForce - b.bottomOutForce;
  else if (sortBy === 'weight-heavy') diff = b.bottomOutForce - a.bottomOutForce;
  else if (sortBy === 'travel-short') diff = a.totalTravel - b.totalTravel;
  else if (sortBy === 'travel-long') diff = b.totalTravel - a.totalTravel;
  else if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
  return diff !== 0 ? diff : a.name.localeCompare(b.name);
}
