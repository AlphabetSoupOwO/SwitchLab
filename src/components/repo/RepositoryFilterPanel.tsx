import { RotateCcw, ShieldAlert, Star, Trophy, X } from 'lucide-react';
import type { RepoFilterState } from '../../types/filter';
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
  WEIGHT_OPTIONS,
} from '../../utils/filterOptions';
import type { RepoFacetCounts } from '../../utils/switchFiltering';
import { FilterChipButton } from './FilterChipButton';
import { RepositoryBrandFilterSection } from './RepositoryBrandFilterSection';

interface RepositoryFilterPanelProps {
  filters: RepoFilterState;
  facets: RepoFacetCounts;
  favoritesCount: number;
  winnersOnly: boolean;
  winnersCount: number;
  rawCount: number;
  culledCount: number;
  quarantinedCount: number;
  quarantineReasonBreakdown?: string;
  filteredCount: number;
  onToggleFilter: <K extends keyof RepoFilterState>(
    key: K,
    value: RepoFilterState[K] extends Array<infer U> ? U : never
  ) => void;
  onToggleFavoritesOnly: () => void;
  onToggleWinnersOnly: () => void;
  onToggleCulledOnly: () => void;
  onToggleShowRaw: () => void;
  onToggleIncludeQuarantined: () => void;
  onOpenDuplicateAudit: () => void;
  onOpenQuarantineAudit: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function RepositoryFilterPanel(props: RepositoryFilterPanelProps) {
  const { filters, facets, onToggleFilter } = props;

  return (
    <div className="p-4 rounded-xl bg-surface border border-line-strong space-y-3">
      <div className="flex items-start sm:items-center justify-between gap-2 pb-2.5 border-b border-line-soft">
        <div className="min-w-0 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5">
          <h3 className="text-xs font-semibold text-ink">Stack Multiple Filters</h3>
          <span className="text-[11px] text-muted leading-snug">
            Select multiple tags within a group to widen, or across groups to narrow.
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={props.onClearAll}
            className="px-2.5 py-1 rounded-md border border-line bg-canvas text-[11px] font-medium text-muted hover:text-ink inline-flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
          <button
            type="button"
            onClick={props.onClose}
            aria-label="Close filters panel"
            className="p-1.5 rounded-md border border-line bg-canvas text-muted hover:text-ink"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <FilterGroup label="Cost Tier (Switch Estimate)" activeCount={filters.costTiers.length}>
          {COST_TIER_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} title={opt.title} mono count={facets.costTiers[opt.id]} active={filters.costTiers.includes(opt.id)} onClick={() => onToggleFilter('costTiers', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Sound Profile" activeCount={filters.sounds.length}>
          {SOUND_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} count={facets.sounds[opt.id]} active={filters.sounds.includes(opt.id)} onClick={() => onToggleFilter('sounds', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Mount Pins" activeCount={filters.pins.length}>
          {PIN_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} title={opt.title} count={facets.pins[opt.id]} active={filters.pins.includes(opt.id)} onClick={() => onToggleFilter('pins', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Est. Volume (Loudness)" activeCount={filters.loudness.length}>
          {LOUDNESS_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} count={facets.loudness[opt.id]} active={filters.loudness.includes(opt.id)} onClick={() => onToggleFilter('loudness', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Factory Lubrication" activeCount={filters.lubes.length}>
          {LUBE_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} title={opt.title} count={facets.lubes[opt.id]} active={filters.lubes.includes(opt.id)} onClick={() => onToggleFilter('lubes', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Studio Tier Grade" activeCount={filters.tiers.length}>
          {TIER_GRADE_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} mono count={facets.tiers[opt.id]} active={filters.tiers.includes(opt.id)} onClick={() => onToggleFilter('tiers', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Bottom-Out Weight" activeCount={filters.weights.length}>
          {WEIGHT_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} title={opt.title} count={facets.weights[opt.id]} active={filters.weights.includes(opt.id)} onClick={() => onToggleFilter('weights', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Polymer Materials" activeCount={filters.materials.length}>
          {MATERIAL_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} count={facets.materials[opt.id]} active={filters.materials.includes(opt.id)} onClick={() => onToggleFilter('materials', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Total Travel" activeCount={filters.travels.length}>
          {TRAVEL_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} count={facets.travels[opt.id]} active={filters.travels.includes(opt.id)} onClick={() => onToggleFilter('travels', opt.id)} />
          ))}
        </FilterGroup>

        <FilterGroup label="Data Source & Evidence" activeCount={filters.sources.length}>
          {SOURCE_OPTIONS.map((opt) => (
            <FilterChipButton key={opt.id} label={opt.label} count={facets.sources[opt.id]} active={filters.sources.includes(opt.id)} onClick={() => onToggleFilter('sources', opt.id)} />
          ))}
        </FilterGroup>
      </div>

      <div className="p-3 rounded-lg bg-canvas/70 border border-line-soft">
        <RepositoryBrandFilterSection
          brands={facets.brands}
          selectedBrands={filters.brands}
          onToggleBrand={(brand) => onToggleFilter('brands', brand)}
        />
      </div>

      <div className="pt-2.5 border-t border-line-soft flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={filters.favoritesOnly}
            onClick={props.onToggleFavoritesOnly}
            className={`px-2.5 py-1.5 sm:py-1 rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap ${
              filters.favoritesOnly ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-amber-accent" fill={filters.favoritesOnly ? 'currentColor' : 'none'} />
            Saved ({props.favoritesCount})
          </button>
          <button
            type="button"
            aria-pressed={props.winnersOnly}
            onClick={props.onToggleWinnersOnly}
            className={`px-2.5 py-1.5 sm:py-1 rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap ${
              props.winnersOnly ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-accent" />
            Winners ({props.winnersCount})
          </button>
          <span className="hidden sm:inline text-line-strong px-0.5">|</span>
          <button
            type="button"
            aria-pressed={filters.culledOnly}
            onClick={props.onToggleCulledOnly}
            className={`px-2.5 py-1.5 sm:py-1 rounded-lg border whitespace-nowrap ${
              filters.culledOnly ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            Merged ({props.culledCount})
          </button>
          <button
            type="button"
            aria-pressed={filters.showRawUnculled}
            onClick={props.onToggleShowRaw}
            className={`px-2.5 py-1.5 sm:py-1 rounded-lg border whitespace-nowrap ${
              filters.showRawUnculled ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            Raw ({props.rawCount})
          </button>
          <button
            type="button"
            onClick={props.onOpenDuplicateAudit}
            className="px-2.5 py-1.5 sm:py-1 rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink whitespace-nowrap"
          >
            Audit
          </button>
          {props.quarantinedCount > 0 && (
            <>
              <button
                type="button"
                aria-pressed={filters.includeQuarantined}
                onClick={props.onToggleIncludeQuarantined}
                title={
                  props.quarantineReasonBreakdown
                    ? `Include quarantined entries in browse, filter & sort (${props.quarantineReasonBreakdown}). Still excluded from RNG & Blind Test.`
                    : 'Include quarantined entries in browse, filter & sort. Still excluded from RNG & Blind Test.'
                }
                className={`px-2.5 py-1.5 sm:py-1 rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap ${
                  filters.includeQuarantined
                    ? 'bg-rose-500/15 border-rose-500/50 text-rose-300 font-semibold'
                    : 'border-line bg-canvas text-muted hover:text-ink hover:border-rose-500/40'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                <span>Include quarantined ({props.quarantinedCount})</span>
              </button>
              <button
                type="button"
                onClick={props.onOpenQuarantineAudit}
                title="Inspect each quarantined switch and why it was flagged"
                className="px-2.5 py-1.5 sm:py-1 rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink hover:border-rose-500/40 whitespace-nowrap"
              >
                Audit quarantined
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={props.onClose}
          className="px-3.5 py-2 sm:py-1.5 rounded-lg bg-cta text-cta-ink font-semibold hover:bg-cta-hover whitespace-nowrap self-end sm:self-auto"
        >
          Show {props.filteredCount} switches
        </button>
      </div>
    </div>
  );
}

function FilterGroup({
  label,
  activeCount,
  children,
}: {
  label: string;
  activeCount: number;
  children: React.ReactNode;
}) {
  return (
    <div className="p-3 rounded-lg bg-canvas/70 border border-line-soft space-y-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle flex items-center justify-between gap-2">
        <span>{label}</span>
        {activeCount > 0 && <span className="font-mono text-amber-accent">({activeCount})</span>}
      </span>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}
