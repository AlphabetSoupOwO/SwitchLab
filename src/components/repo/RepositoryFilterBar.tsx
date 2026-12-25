import { useState } from 'react';
import { ArrowUpDown, ChevronDown, Dices, LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  countAdvancedPanelFilters,
  type RepoFilterState,
  type SortOption,
} from '../../types/filter';
import { buildActiveFilterChips, getSortShortLabel, TYPE_OPTIONS } from '../../utils/filterOptions';
import type { RepoFacetCounts } from '../../utils/switchFiltering';
import { QuarantineBadge } from '../QuarantineBadge';
import { ActiveFilterChipsBar } from './ActiveFilterChipsBar';
import { RepositoryFilterPanel } from './RepositoryFilterPanel';
import { RepositorySortPanel } from './RepositorySortPanel';

export type { SortOption };

interface RepositoryFilterBarProps {
  filters: RepoFilterState;
  facets: RepoFacetCounts;
  favoritesCount: number;
  winnersOnly: boolean;
  winnersCount: number;
  filteredCount: number;
  totalCount: number;
  rawCount: number;
  culledCount: number;
  activePoolCount: number;
  quarantinedCount: number;
  quarantineReasonBreakdown?: string;
  searchQuarantinedMatchCount: number;
  onQueryChange: (val: string) => void;
  onToggleFilter: <K extends keyof RepoFilterState>(
    key: K,
    value: RepoFilterState[K] extends Array<infer U> ? U : never
  ) => void;
  onClearTypes: () => void;
  onToggleFavoritesOnly: () => void;
  onToggleWinnersOnly: () => void;
  onResetWinnersOnly?: () => void;
  onSortChange: (val: SortOption) => void;
  onViewModeChange: (mode: 'grid' | 'map') => void;
  onToggleCulledOnly: () => void;
  onToggleShowRaw: () => void;
  onToggleIncludeQuarantined: () => void;
  onOpenDuplicateAudit: () => void;
  onOpenQuarantineAudit: () => void;
  onClearAll: () => void;
  onSurpriseMe?: () => void;
}

export function RepositoryFilterBar(props: RepositoryFilterBarProps) {
  const [openPanel, setOpenPanel] = useState<'none' | 'filters' | 'sort'>('none');
  const { filters, facets } = props;

  const panelActiveCount = countAdvancedPanelFilters(filters, props.winnersOnly);
  const sortActive = filters.sortBy !== 'default';
  const chips = buildActiveFilterChips(filters, props.winnersOnly, {
    toggle: props.onToggleFilter,
    clearFavorites: () => { if (filters.favoritesOnly) props.onToggleFavoritesOnly(); },
    clearWinners: () => props.onResetWinnersOnly?.(),
    clearCulled: () => { if (filters.culledOnly) props.onToggleCulledOnly(); },
    clearQuarantined: () => { if (filters.includeQuarantined) props.onToggleIncludeQuarantined(); },
  });
  const hasQuery = filters.query.trim().length > 0;
  const visibleQuarantinedCount = !filters.includeQuarantined && hasQuery ? props.searchQuarantinedMatchCount : props.quarantinedCount;
  const countLabel = `${props.filteredCount} / ${props.totalCount}`;
  const countTitle =
    !filters.includeQuarantined && hasQuery && props.searchQuarantinedMatchCount > 0
      ? `${props.filteredCount - props.searchQuarantinedMatchCount} active + ${props.searchQuarantinedMatchCount} quarantined via search.`
      : undefined;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="relative flex-1 xl:max-w-sm min-w-0">
          <Search className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => props.onQueryChange(e.target.value)}
            placeholder="Search switches, brands, or materials..."
            className="w-full pl-9 pr-9 py-2.5 sm:py-1.5 text-base sm:text-xs bg-surface border border-line rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => props.onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-subtle hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 p-1 rounded-lg bg-surface border border-line overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              aria-pressed={filters.types.length === 0}
              onClick={props.onClearTypes}
              className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filters.types.length === 0 ? 'bg-surface-active text-ink font-semibold' : 'text-muted hover:text-ink'
              }`}
            >
              All
            </button>
            {TYPE_OPTIONS.map((t) => {
              const active = filters.types.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  title={`Toggle ${t.label} (multi-select)`}
                  onClick={() => props.onToggleFilter('types', t.id)}
                  className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold'
                      : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
            <button
              type="button"
              aria-expanded={openPanel === 'sort'}
              aria-label={`Sort switches: ${getSortShortLabel(filters.sortBy)}`}
              onClick={() => setOpenPanel((p) => (p === 'sort' ? 'none' : 'sort'))}
              className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap flex items-center justify-center sm:justify-start gap-1.5 ${
                openPanel === 'sort' || sortActive
                  ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                  : 'border-line bg-surface text-ink-2 hover:border-line-strong'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-amber-accent shrink-0" />
              <span>Sort: {getSortShortLabel(filters.sortBy)}</span>
              <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openPanel === 'sort' ? 'rotate-180' : ''}`} />
            </button>

            <button
              type="button"
              aria-expanded={openPanel === 'filters'}
              onClick={() => setOpenPanel((p) => (p === 'filters' ? 'none' : 'filters'))}
              className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap flex items-center justify-center sm:justify-start gap-1.5 shrink-0 ${
                openPanel === 'filters' || panelActiveCount > 0
                  ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                  : 'border-line bg-surface text-ink-2 hover:border-line-strong'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-accent shrink-0" />
              <span>Filters{panelActiveCount > 0 ? ` (${panelActiveCount})` : ''}</span>
              <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openPanel === 'filters' ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-surface border border-line shrink-0">
            <button
              type="button"
              aria-label="Card grid view"
              aria-pressed={filters.viewMode === 'grid'}
              onClick={() => props.onViewModeChange('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                filters.viewMode === 'grid' ? 'bg-surface-active text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="2D acoustic map view"
              aria-pressed={filters.viewMode === 'map'}
              onClick={() => props.onViewModeChange('map')}
              className={`p-1.5 rounded-md transition-colors ${
                filters.viewMode === 'map' ? 'bg-surface-active text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto sm:ml-auto xl:ml-0">
            {props.onSurpriseMe && (
              <button
                type="button"
                onClick={props.onSurpriseMe}
                className="px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Dices className="w-3.5 h-3.5 shrink-0" />
                <span>Surprise</span>
              </button>
            )}

            <span className="font-mono text-xs tabular-nums text-muted whitespace-nowrap" title={countTitle}>
              {countLabel}
            </span>

            {visibleQuarantinedCount > 0 && (
              <button
                type="button"
                onClick={props.onOpenQuarantineAudit}
                title={
                  props.quarantineReasonBreakdown
                    ? `Quarantined: ${props.quarantineReasonBreakdown}. Click to audit why.`
                    : `${visibleQuarantinedCount} quarantined switches. Click to audit why.`
                }
                aria-label={`${visibleQuarantinedCount} quarantined switches. Click to audit why.`}
                className="inline-flex items-center px-1.5 py-1 rounded-md hover:bg-surface border border-transparent hover:border-line transition-colors shrink-0"
              >
                <QuarantineBadge
                  count={visibleQuarantinedCount}
                  detail={
                    props.quarantineReasonBreakdown
                      ? `Breakdown: ${props.quarantineReasonBreakdown}. Click to audit why.`
                      : 'Excluded from default browsing & RNG. Click to audit why.'
                  }
                />
              </button>
            )}
          </div>
        </div>
      </div>

      <ActiveFilterChipsBar
        chips={chips}
        filteredCount={props.filteredCount}
        totalCount={props.totalCount}
        onClearAll={props.onClearAll}
      />

      {openPanel === 'sort' && (
        <RepositorySortPanel
          sortBy={filters.sortBy}
          filteredCount={props.filteredCount}
          onSortChange={props.onSortChange}
          onClose={() => setOpenPanel('none')}
        />
      )}

      {openPanel === 'filters' && (
        <RepositoryFilterPanel
          filters={filters}
          facets={facets}
          favoritesCount={props.favoritesCount}
          winnersOnly={props.winnersOnly}
          winnersCount={props.winnersCount}
          rawCount={props.rawCount}
          culledCount={props.culledCount}
          quarantinedCount={props.quarantinedCount}
          quarantineReasonBreakdown={props.quarantineReasonBreakdown}
          filteredCount={props.filteredCount}
          onToggleFilter={props.onToggleFilter}
          onToggleFavoritesOnly={props.onToggleFavoritesOnly}
          onToggleWinnersOnly={props.onToggleWinnersOnly}
          onToggleCulledOnly={props.onToggleCulledOnly}
          onToggleShowRaw={props.onToggleShowRaw}
          onToggleIncludeQuarantined={props.onToggleIncludeQuarantined}
          onOpenDuplicateAudit={props.onOpenDuplicateAudit}
          onOpenQuarantineAudit={props.onOpenQuarantineAudit}
          onClearAll={props.onClearAll}
          onClose={() => setOpenPanel('none')}
        />
      )}
    </div>
  );
}
