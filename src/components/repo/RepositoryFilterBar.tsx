import { LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import type { SoundProfile, SwitchType } from '../../types/switch';

export type SortOption = 'default' | 'overall' | 'smoothness' | 'quietness' | 'speed' | 'score' | 'pitch-low' | 'weight-light' | 'weight-heavy';

const TYPE_FILTERS: Array<{ id: SwitchType | 'all'; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'linear', label: 'Linear' },
  { id: 'tactile', label: 'Tactile' },
  { id: 'clicky', label: 'Clicky' },
  { id: 'silent', label: 'Silent' },
];

const SOUND_FILTERS: Array<{ id: SoundProfile | 'all'; label: string }> = [
  { id: 'all', label: 'All Profiles' },
  { id: 'thock', label: 'Thock' },
  { id: 'clack', label: 'Clack' },
  { id: 'marbly', label: 'Marbly' },
  { id: 'creamy', label: 'Creamy' },
  { id: 'crisp', label: 'Crisp' },
  { id: 'muted', label: 'Muted' },
];

interface RepositoryFilterBarProps {
  query: string;
  typeFilter: SwitchType | 'all';
  soundFilter: SoundProfile | 'all';
  favoritesOnly: boolean;
  favoritesCount: number;
  sortBy: SortOption;
  showExtraFilters: boolean;
  viewMode: 'grid' | 'map';
  filteredCount: number;
  totalCount: number;
  isSimple?: boolean;
  onQueryChange: (val: string) => void;
  onTypeChange: (val: SwitchType | 'all') => void;
  onSoundChange: (val: SoundProfile | 'all') => void;
  onToggleFavoritesOnly: () => void;
  onSortChange: (val: SortOption) => void;
  onToggleExtraFilters: () => void;
  onViewModeChange: (mode: 'grid' | 'map') => void;
}

export function RepositoryFilterBar(props: RepositoryFilterBarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={props.query}
            onChange={(e) => props.onQueryChange(e.target.value)}
            placeholder="Search switches, brands, or materials..."
            className="w-full pl-9 pr-9 py-2 text-base sm:text-sm bg-surface border border-line rounded-md text-ink placeholder:text-subtle focus:outline-none focus:border-[#F59E0B]"
          />
          {props.query && (
            <button
              type="button"
              onClick={() => props.onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-subtle hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!props.isSimple && (
            <div className="flex items-center gap-1 p-1 rounded-md bg-surface border border-line">
              <button
                type="button"
                onClick={() => props.onViewModeChange('grid')}
                className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded flex items-center gap-1 transition-colors whitespace-nowrap ${props.viewMode === 'grid' ? 'bg-panel text-amber-accent border border-[#F59E0B]/40' : 'text-muted hover:text-ink'}`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Grid
              </button>
              <button
                type="button"
                onClick={() => props.onViewModeChange('map')}
                className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded flex items-center gap-1 transition-colors whitespace-nowrap ${props.viewMode === 'map' ? 'bg-panel text-cyan-accent border border-[#06B6D4]/40' : 'text-muted hover:text-ink'}`}
              >
                <MapIcon className="w-3.5 h-3.5" /> 2D Map
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 p-1 rounded-md bg-surface border border-line overflow-x-auto no-scrollbar max-w-full">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => props.onTypeChange(t.id)}
                className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${props.typeFilter === t.id ? 'bg-panel text-amber-accent border border-[#F59E0B]/40' : 'text-muted hover:text-ink'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {!props.isSimple && (
            <button
              type="button"
              onClick={props.onToggleExtraFilters}
              className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap flex items-center gap-1.5 ${props.showExtraFilters ? 'border-[#06B6D4]/50 bg-[#06B6D4]/12 text-cyan-tint' : 'border-line bg-surface text-muted hover:text-ink'}`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Sound
            </button>
          )}

          <button
            type="button"
            onClick={props.onToggleFavoritesOnly}
            className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap flex items-center gap-1.5 ${props.favoritesOnly ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-amber-tint' : 'border-line bg-surface text-muted hover:text-ink'}`}
          >
            <Star className="w-3.5 h-3.5" fill={props.favoritesOnly ? 'currentColor' : 'none'} />
            Saved ({props.favoritesCount})
          </button>

          {!props.isSimple && (
            <select
              aria-label="Sort switches"
              value={props.sortBy}
              onChange={(e) => props.onSortChange(e.target.value as SortOption)}
              className="flex-1 sm:flex-initial min-w-[140px] px-3 py-2 sm:py-1.5 text-base sm:text-xs font-medium rounded-md border border-line bg-surface text-ink-3 focus:outline-none focus:border-[#F59E0B]"
            >
              <option value="default">Sort: Featured</option>
              <option value="overall">Sort: Overall Index</option>
              <option value="smoothness">Sort: Smoothest</option>
              <option value="quietness">Sort: Quietest (Office)</option>
              <option value="speed">Sort: Fastest (Gaming)</option>
              <option value="score">Sort: Benchmark Score</option>
              <option value="pitch-low">Sort: Deepest Pitch</option>
              <option value="weight-light">Sort: Lightest Weight</option>
              <option value="weight-heavy">Sort: Heaviest Weight</option>
            </select>
          )}
        </div>
      </div>

      {!props.isSimple && props.showExtraFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-md bg-surface border border-line overflow-x-auto no-scrollbar max-w-full">
            {SOUND_FILTERS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => props.onSoundChange(s.id)}
                className={`px-2.5 py-1.5 sm:py-1 text-xs rounded transition-colors whitespace-nowrap shrink-0 ${props.soundFilter === s.id ? 'bg-panel text-cyan-accent font-medium border border-[#06B6D4]/40' : 'text-muted hover:text-ink'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs tabular-nums text-muted">{props.filteredCount} of {props.totalCount} switches</span>
        </div>
      )}
    </div>
  );
}
