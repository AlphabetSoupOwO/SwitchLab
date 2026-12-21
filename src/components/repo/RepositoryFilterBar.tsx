import { useState } from 'react';
import { Dices, LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, Star, Trophy, X } from 'lucide-react';
import type { SoundProfile, SwitchType } from '../../types/switch';

export type SortOption = 'default' | 'overall' | 'smoothness' | 'quietness' | 'speed' | 'score' | 'pitch-low' | 'weight-light' | 'weight-heavy';

const TYPE_FILTERS: Array<{ id: SwitchType | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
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
  winnersOnly: boolean;
  winnersCount: number;
  sortBy: SortOption;
  viewMode: 'grid' | 'map';
  filteredCount: number;
  totalCount: number;
  rawCount: number;
  culledCount: number;
  culledOnly: boolean;
  showRawUnculled: boolean;
  onQueryChange: (val: string) => void;
  onTypeChange: (val: SwitchType | 'all') => void;
  onSoundChange: (val: SoundProfile | 'all') => void;
  onToggleFavoritesOnly: () => void;
  onToggleWinnersOnly: () => void;
  onSortChange: (val: SortOption) => void;
  onViewModeChange: (mode: 'grid' | 'map') => void;
  onToggleCulledOnly: () => void;
  onToggleShowRaw: () => void;
  onOpenDuplicateAudit: () => void;
  onSurpriseMe?: () => void;
}

export function RepositoryFilterBar(props: RepositoryFilterBarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeExtraCount =
    (props.soundFilter !== 'all' ? 1 : 0) +
    (props.favoritesOnly ? 1 : 0) +
    (props.winnersOnly ? 1 : 0) +
    (props.sortBy !== 'default' ? 1 : 0) +
    (props.viewMode === 'map' ? 1 : 0) +
    (props.culledOnly ? 1 : 0) +
    (props.showRawUnculled ? 1 : 0);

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
            className="w-full pl-9 pr-9 py-2.5 sm:py-2 text-base sm:text-sm bg-surface border border-line rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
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
          <div className="flex items-center gap-1 p-1 rounded-lg bg-surface border border-line overflow-x-auto no-scrollbar max-w-full">
            {TYPE_FILTERS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={props.typeFilter === t.id}
                onClick={() => props.onTypeChange(t.id)}
                className={`px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  props.typeFilter === t.id ? 'bg-surface-active text-ink font-semibold' : 'text-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((p) => !p)}
            className={`px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              filtersOpen || activeExtraCount > 0
                ? 'border-amber-accent/60 bg-surface-active text-ink font-semibold'
                : 'border-line bg-surface text-ink-2 hover:border-line-strong'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-accent shrink-0" />
            <span>Filters &amp; Sort{activeExtraCount > 0 ? ` (${activeExtraCount})` : ''}</span>
          </button>

          {props.onSurpriseMe && (
            <button
              type="button"
              onClick={props.onSurpriseMe}
              className="px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <Dices className="w-3.5 h-3.5 shrink-0" />
              <span>Surprise Me</span>
            </button>
          )}

          <span className="font-mono text-xs tabular-nums text-muted ml-auto lg:ml-1">
            {props.filteredCount} / {props.totalCount}
          </span>
        </div>
      </div>

      {filtersOpen && (
        <div className="p-4 rounded-xl bg-surface border border-line-strong space-y-3.5 studio-float-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">Sound Profile</span>
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-canvas border border-line">
              {SOUND_FILTERS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={props.soundFilter === s.id}
                  onClick={() => props.onSoundChange(s.id)}
                  className={`px-2.5 py-1.5 sm:py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                    props.soundFilter === s.id ? 'bg-surface-active text-ink font-semibold' : 'text-muted hover:text-ink'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-line-soft">
            <label className="space-y-1 text-xs">
              <span className="text-muted block">Sort Order</span>
              <select
                aria-label="Sort switches"
                value={props.sortBy}
                onChange={(e) => props.onSortChange(e.target.value as SortOption)}
                className="w-full px-3 py-2 sm:py-1.5 text-base sm:text-xs font-medium rounded-lg border border-line bg-canvas text-ink focus:outline-none focus:border-amber-accent"
              >
                <option value="default">Featured Order</option>
                <option value="overall">Overall Index</option>
                <option value="smoothness">Smoothest</option>
                <option value="quietness">Quietest (Office)</option>
                <option value="speed">Fastest (Gaming)</option>
                <option value="score">Community Score (Raw)</option>
                <option value="pitch-low">Deepest Pitch</option>
                <option value="weight-light">Lightest Weight</option>
                <option value="weight-heavy">Heaviest Weight</option>
              </select>
            </label>

            <div className="space-y-1 text-xs">
              <span className="text-muted block">Display View</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-canvas border border-line">
                <button
                  type="button"
                  aria-pressed={props.viewMode === 'grid'}
                  onClick={() => props.onViewModeChange('grid')}
                  className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md flex items-center justify-center gap-1 whitespace-nowrap ${
                    props.viewMode === 'grid' ? 'bg-surface-active text-ink font-semibold' : 'text-muted hover:text-ink'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Cards
                </button>
                <button
                  type="button"
                  aria-pressed={props.viewMode === 'map'}
                  onClick={() => props.onViewModeChange('map')}
                  className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md flex items-center justify-center gap-1 whitespace-nowrap ${
                    props.viewMode === 'map' ? 'bg-surface-active text-ink font-semibold' : 'text-muted hover:text-ink'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" /> 2D Map
                </button>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <span className="text-muted block">Collection</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  aria-pressed={props.favoritesOnly}
                  onClick={props.onToggleFavoritesOnly}
                  className={`px-2 py-2 sm:py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                    props.favoritesOnly
                      ? 'border-amber-accent bg-surface-active text-ink font-semibold'
                      : 'border-line bg-canvas text-muted hover:text-ink'
                  }`}
                >
                  <Star className="w-3.5 h-3.5 text-amber-accent shrink-0" fill={props.favoritesOnly ? 'currentColor' : 'none'} />
                  Saved ({props.favoritesCount})
                </button>
                <button
                  type="button"
                  aria-pressed={props.winnersOnly}
                  onClick={props.onToggleWinnersOnly}
                  className={`px-2 py-2 sm:py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                    props.winnersOnly
                      ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                      : 'border-line bg-canvas text-muted hover:text-ink'
                  }`}
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-accent shrink-0" />
                  Winners ({props.winnersCount})
                </button>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <span className="text-muted block">Scraper Deduplication ({props.culledCount} merged)</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={props.culledOnly}
                  onClick={props.onToggleCulledOnly}
                  className={`flex-1 px-2.5 py-2 sm:py-1.5 text-xs rounded-lg border whitespace-nowrap ${
                    props.culledOnly ? 'border-amber-accent bg-surface-active text-ink font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
                  }`}
                >
                  Merged
                </button>
                <button
                  type="button"
                  aria-pressed={props.showRawUnculled}
                  onClick={props.onToggleShowRaw}
                  className={`flex-1 px-2.5 py-2 sm:py-1.5 text-xs rounded-lg border whitespace-nowrap ${
                    props.showRawUnculled ? 'border-amber-accent bg-surface-active text-ink font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
                  }`}
                >
                  Raw ({props.rawCount})
                </button>
                <button
                  type="button"
                  onClick={props.onOpenDuplicateAudit}
                  className="px-2.5 py-2 sm:py-1.5 text-xs rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink whitespace-nowrap"
                >
                  Audit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
