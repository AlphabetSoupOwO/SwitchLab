import type {
  DataSourceFilter,
  LoudnessBucket,
  LubeFilterOption,
  MaterialFamily,
  PinFilterOption,
  RepoFilterState,
  SortOption,
  TierGradeFilter,
  TravelBucket,
  WeightBucket,
} from '../types/filter';
import type { SoundProfile, SwitchType } from '../types/switch';
import type { CostTierNumber } from './costPredictor';

export interface FilterChipOption<T extends string | number> {
  id: T;
  label: string;
  title?: string;
}

export const TYPE_OPTIONS: FilterChipOption<SwitchType>[] = [
  { id: 'linear', label: 'Linear' },
  { id: 'tactile', label: 'Tactile' },
  { id: 'clicky', label: 'Clicky' },
  { id: 'silent', label: 'Silent' },
];

export const SOUND_OPTIONS: FilterChipOption<SoundProfile>[] = [
  { id: 'thock', label: 'Thock' },
  { id: 'clack', label: 'Clack' },
  { id: 'marbly', label: 'Marbly' },
  { id: 'creamy', label: 'Creamy' },
  { id: 'crisp', label: 'Crisp' },
  { id: 'muted', label: 'Muted' },
];

export const COST_TIER_OPTIONS: FilterChipOption<CostTierNumber>[] = [
  { id: 1, label: '$', title: 'Budget' },
  { id: 2, label: '$$', title: 'Value' },
  { id: 3, label: '$$$', title: 'Mid-Range' },
  { id: 4, label: '$$$$', title: 'Enthusiast' },
  { id: 5, label: '$$$$$', title: 'Boutique' },
];

export const PIN_OPTIONS: FilterChipOption<PinFilterOption>[] = [
  { id: '3-pin', label: '3-pin', title: 'Includes switches with a 3-pin variant' },
  { id: '5-pin', label: '5-pin', title: 'Includes switches with a 5-pin variant' },
  { id: 'both', label: '3 & 5-pin', title: 'Switches available in both 3-pin and 5-pin' },
];

export const LUBE_OPTIONS: FilterChipOption<LubeFilterOption>[] = [
  { id: 'lubed', label: 'Lubed', title: 'Includes switches with a factory-lubed option' },
  { id: 'dry', label: 'Dry', title: 'Includes switches with a dry stock option' },
  { id: 'both', label: 'Dry & Lubed', title: 'Merged entries with both dry and lubed variants' },
];

export const WEIGHT_OPTIONS: FilterChipOption<WeightBucket>[] = [
  { id: 'feather', label: '≤50g', title: 'Feather-light bottom-out' },
  { id: 'light', label: '51–58g', title: 'Light bottom-out' },
  { id: 'mid', label: '59–65g', title: 'Mid-weight bottom-out' },
  { id: 'firm', label: '66–74g', title: 'Firm bottom-out' },
  { id: 'heavy', label: '75g+', title: 'Heavy bottom-out' },
];

export const TRAVEL_OPTIONS: FilterChipOption<TravelBucket>[] = [
  { id: 'short', label: 'Short ≤3.65mm' },
  { id: 'standard', label: 'Standard 3.7–4.05mm' },
  { id: 'deep', label: 'Deep >4.05mm' },
];

export const LOUDNESS_OPTIONS: FilterChipOption<LoudnessBucket>[] = [
  { id: 'quiet', label: 'Quiet ≤44dBA' },
  { id: 'moderate', label: 'Moderate 45–54' },
  { id: 'lively', label: 'Lively 55–62' },
  { id: 'loud', label: 'Loud 63+' },
];

export const TIER_GRADE_OPTIONS: FilterChipOption<TierGradeFilter>[] = [
  { id: 'S', label: 'S' },
  { id: 'A+', label: 'A+' },
  { id: 'A', label: 'A' },
  { id: 'B+', label: 'B+' },
  { id: 'B', label: 'B' },
  { id: 'C', label: 'C' },
];

export const SOURCE_OPTIONS: FilterChipOption<DataSourceFilter>[] = [
  { id: 'curated', label: 'Curated Ref' },
  { id: 'csv-measured', label: 'Measured CSV' },
  { id: 'scorecard', label: 'Review Score' },
  { id: 'audio-wav', label: 'Analyzed WAV' },
  { id: 'switchdb', label: 'SwitchDB Specs' },
];

export const MATERIAL_OPTIONS: FilterChipOption<MaterialFamily>[] = [
  { id: 'pom', label: 'POM' },
  { id: 'nylon', label: 'Nylon / PA' },
  { id: 'pc', label: 'PC' },
  { id: 'uhmwpe', label: 'UHMWPE / UPE' },
  { id: 'ink', label: 'Ink' },
  { id: 'milky', label: 'Milky' },
];

export interface SortOptionItem {
  id: SortOption;
  label: string;
  shortLabel: string;
}

export const SORT_GROUPS: Array<{ label: string; options: SortOptionItem[] }> = [
  {
    label: 'Recommended',
    options: [
      { id: 'default', label: 'Featured Order', shortLabel: 'Featured' },
      { id: 'overall', label: 'Overall Rating', shortLabel: 'Rating' },
      { id: 'score', label: 'Community Score', shortLabel: 'Score' },
      { id: 'name-asc', label: 'Name (A → Z)', shortLabel: 'A → Z' },
    ],
  },
  {
    label: 'Cost & Hardware',
    options: [
      { id: 'cost-low', label: 'Cost ($ → $$$$$)', shortLabel: 'Cost ↑' },
      { id: 'cost-high', label: 'Cost ($$$$$ → $)', shortLabel: 'Cost ↓' },
      { id: 'pins-3', label: 'Pins (3-pin First)', shortLabel: '3-pin' },
      { id: 'pins-5', label: 'Pins (5-pin First)', shortLabel: '5-pin' },
    ],
  },
  {
    label: 'Feel & Mechanics',
    options: [
      { id: 'smoothness', label: 'Smoothest', shortLabel: 'Smooth' },
      { id: 'speed', label: 'Fastest (Gaming)', shortLabel: 'Fast' },
      { id: 'weight-light', label: 'Lightest Weight', shortLabel: 'Light' },
      { id: 'weight-heavy', label: 'Heaviest Weight', shortLabel: 'Heavy' },
      { id: 'travel-short', label: 'Shortest Travel', shortLabel: 'Short' },
      { id: 'travel-long', label: 'Longest Travel', shortLabel: 'Long' },
    ],
  },
  {
    label: 'Acoustics',
    options: [
      { id: 'loudness-low', label: 'Quietest (Est. dBA)', shortLabel: 'Quietest' },
      { id: 'loudness-high', label: 'Loudest (Est. dBA)', shortLabel: 'Loudest' },
      { id: 'pitch-low', label: 'Deepest Pitch', shortLabel: 'Deep' },
      { id: 'pitch-high', label: 'Brightest Pitch', shortLabel: 'Bright' },
    ],
  },
];

const SORT_OPTION_MAP: Map<SortOption, SortOptionItem> = new Map(
  SORT_GROUPS.flatMap((group) => group.options.map((opt) => [opt.id, opt] as const))
);

export function getSortShortLabel(sortBy: SortOption): string {
  return SORT_OPTION_MAP.get(sortBy)?.shortLabel ?? 'Featured';
}

export function getSortLabel(sortBy: SortOption): string {
  return SORT_OPTION_MAP.get(sortBy)?.label ?? 'Featured Order';
}

export interface ActiveChipDescriptor {
  id: string;
  group: string;
  label: string;
  onRemove: () => void;
}

const findLabel = <T extends string | number>(list: FilterChipOption<T>[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? String(id);

export function buildActiveFilterChips(
  state: RepoFilterState,
  winnersOnly: boolean,
  actions: {
    toggle: <K extends keyof RepoFilterState>(key: K, value: RepoFilterState[K] extends Array<infer U> ? U : never) => void;
    clearFavorites: () => void;
    clearWinners: () => void;
    clearCulled: () => void;
    clearQuarantined?: () => void;
  }
): ActiveChipDescriptor[] {
  const chips: ActiveChipDescriptor[] = [];
  for (const v of state.types) chips.push({ id: `type:${v}`, group: 'Type', label: findLabel(TYPE_OPTIONS, v), onRemove: () => actions.toggle('types', v) });
  for (const v of state.sounds) chips.push({ id: `sound:${v}`, group: 'Sound', label: findLabel(SOUND_OPTIONS, v), onRemove: () => actions.toggle('sounds', v) });
  for (const v of state.costTiers) chips.push({ id: `cost:${v}`, group: 'Cost', label: findLabel(COST_TIER_OPTIONS, v), onRemove: () => actions.toggle('costTiers', v) });
  for (const v of state.pins) chips.push({ id: `pin:${v}`, group: 'Pins', label: findLabel(PIN_OPTIONS, v), onRemove: () => actions.toggle('pins', v) });
  for (const v of state.lubes) chips.push({ id: `lube:${v}`, group: 'Lube', label: findLabel(LUBE_OPTIONS, v), onRemove: () => actions.toggle('lubes', v) });
  for (const v of state.weights) chips.push({ id: `weight:${v}`, group: 'Weight', label: findLabel(WEIGHT_OPTIONS, v), onRemove: () => actions.toggle('weights', v) });
  for (const v of state.travels) chips.push({ id: `travel:${v}`, group: 'Travel', label: findLabel(TRAVEL_OPTIONS, v), onRemove: () => actions.toggle('travels', v) });
  for (const v of state.loudness) chips.push({ id: `dba:${v}`, group: 'Volume', label: findLabel(LOUDNESS_OPTIONS, v), onRemove: () => actions.toggle('loudness', v) });
  for (const v of state.tiers) chips.push({ id: `tier:${v}`, group: 'Tier', label: v, onRemove: () => actions.toggle('tiers', v) });
  for (const v of state.sources) chips.push({ id: `src:${v}`, group: 'Source', label: findLabel(SOURCE_OPTIONS, v), onRemove: () => actions.toggle('sources', v) });
  for (const v of state.materials) chips.push({ id: `mat:${v}`, group: 'Material', label: findLabel(MATERIAL_OPTIONS, v), onRemove: () => actions.toggle('materials', v) });
  for (const v of state.brands) chips.push({ id: `brand:${v}`, group: 'Brand', label: v, onRemove: () => actions.toggle('brands', v) });
  if (state.favoritesOnly) chips.push({ id: 'col:fav', group: 'Collection', label: 'Saved', onRemove: actions.clearFavorites });
  if (winnersOnly) chips.push({ id: 'col:win', group: 'Collection', label: 'Winners', onRemove: actions.clearWinners });
  if (state.culledOnly) chips.push({ id: 'col:culled', group: 'Dedupe', label: 'Merged only', onRemove: actions.clearCulled });
  if (state.includeQuarantined && actions.clearQuarantined) {
    chips.push({ id: 'pool:quarantined', group: 'Pool', label: 'Incl. Quarantined', onRemove: actions.clearQuarantined });
  }
  return chips;
}
