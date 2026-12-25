import type { SoundProfile, SwitchType } from './switch';
import type { CostTierNumber } from '../utils/costPredictor';

export type SortOption =
  | 'default'
  | 'overall'
  | 'smoothness'
  | 'speed'
  | 'score'
  | 'cost-low'
  | 'cost-high'
  | 'pins-3'
  | 'pins-5'
  | 'pitch-low'
  | 'pitch-high'
  | 'loudness-low'
  | 'loudness-high'
  | 'weight-light'
  | 'weight-heavy'
  | 'travel-short'
  | 'travel-long'
  | 'name-asc';

export type PinFilterOption = '3-pin' | '5-pin' | 'both';
export type LubeFilterOption = 'lubed' | 'dry' | 'both';
export type WeightBucket = 'feather' | 'light' | 'mid' | 'firm' | 'heavy';
export type TravelBucket = 'short' | 'standard' | 'deep';
export type LoudnessBucket = 'quiet' | 'moderate' | 'lively' | 'loud';
export type TierGradeFilter = 'S' | 'A+' | 'A' | 'B+' | 'B' | 'C';
export type DataSourceFilter = 'curated' | 'csv-measured' | 'scorecard' | 'audio-wav' | 'switchdb';
export type MaterialFamily = 'pom' | 'nylon' | 'pc' | 'uhmwpe' | 'ink' | 'milky';

export interface RepoFilterState {
  query: string;
  types: SwitchType[];
  sounds: SoundProfile[];
  costTiers: CostTierNumber[];
  pins: PinFilterOption[];
  lubes: LubeFilterOption[];
  weights: WeightBucket[];
  travels: TravelBucket[];
  loudness: LoudnessBucket[];
  tiers: TierGradeFilter[];
  sources: DataSourceFilter[];
  materials: MaterialFamily[];
  brands: string[];
  favoritesOnly: boolean;
  culledOnly: boolean;
  showRawUnculled: boolean;
  includeQuarantined: boolean;
  sortBy: SortOption;
  viewMode: 'grid' | 'map';
}

export const DEFAULT_REPO_FILTERS: RepoFilterState = {
  query: '',
  types: [],
  sounds: [],
  costTiers: [],
  pins: [],
  lubes: [],
  weights: [],
  travels: [],
  loudness: [],
  tiers: [],
  sources: [],
  materials: [],
  brands: [],
  favoritesOnly: false,
  culledOnly: false,
  showRawUnculled: false,
  includeQuarantined: false,
  sortBy: 'default',
  viewMode: 'grid',
};

export function toggleArrayValue<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function countActiveRepoFilters(state: RepoFilterState, winnersOnly = false): number {
  return (
    state.types.length +
    state.sounds.length +
    state.costTiers.length +
    state.pins.length +
    state.lubes.length +
    state.weights.length +
    state.travels.length +
    state.loudness.length +
    state.tiers.length +
    state.sources.length +
    state.materials.length +
    state.brands.length +
    (state.favoritesOnly ? 1 : 0) +
    (winnersOnly ? 1 : 0) +
    (state.culledOnly ? 1 : 0)
  );
}

export function countAdvancedPanelFilters(state: RepoFilterState, winnersOnly = false): number {
  return (
    state.sounds.length +
    state.costTiers.length +
    state.pins.length +
    state.lubes.length +
    state.weights.length +
    state.travels.length +
    state.loudness.length +
    state.tiers.length +
    state.sources.length +
    state.materials.length +
    state.brands.length +
    (state.favoritesOnly ? 1 : 0) +
    (winnersOnly ? 1 : 0) +
    (state.culledOnly ? 1 : 0) +
    (state.showRawUnculled ? 1 : 0)
  );
}
