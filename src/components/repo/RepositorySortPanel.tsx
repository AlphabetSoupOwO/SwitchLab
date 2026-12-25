import { RotateCcw, X } from 'lucide-react';
import type { SortOption } from '../../types/filter';
import { getSortLabel, SORT_GROUPS } from '../../utils/filterOptions';

interface RepositorySortPanelProps {
  sortBy: SortOption;
  filteredCount: number;
  onSortChange: (val: SortOption) => void;
  onClose: () => void;
}

export function RepositorySortPanel({
  sortBy,
  filteredCount,
  onSortChange,
  onClose,
}: RepositorySortPanelProps) {
  const isCustom = sortBy !== 'default';

  return (
    <div className="p-4 rounded-xl bg-surface border border-line-strong space-y-3">
      <div className="flex items-start sm:items-center justify-between gap-2 pb-2.5 border-b border-line-soft">
        <div className="min-w-0 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5">
          <h3 className="text-xs font-semibold text-ink">Sort Switches</h3>
          <span className="text-[11px] text-muted leading-snug">
            Order the {filteredCount} matching switches by rating, hardware, feel, or acoustics.
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!isCustom}
            onClick={() => onSortChange('default')}
            className={`px-2.5 py-1 rounded-md border border-line bg-canvas text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
              isCustom ? 'text-muted hover:text-ink' : 'text-subtle/60 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sort panel"
            className="p-1.5 rounded-md border border-line bg-canvas text-muted hover:text-ink"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {SORT_GROUPS.map((group) => {
          const hasActive = group.options.some((opt) => opt.id === sortBy);
          return (
            <div
              key={group.label}
              className="p-3 rounded-lg bg-canvas/70 border border-line-soft space-y-2"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle flex items-center justify-between gap-2">
                <span>{group.label}</span>
                {hasActive && <span className="text-amber-accent font-medium normal-case tracking-normal">Active</span>}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {group.options.map((opt) => {
                  const active = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSortChange(opt.id)}
                      className={`px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 rounded-lg border text-xs transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold'
                          : 'bg-surface border-line text-muted hover:text-ink hover:border-line-strong'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-2.5 border-t border-line-soft flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span className="text-muted">
          Sorted by <span className="font-semibold text-ink">{getSortLabel(sortBy)}</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 sm:py-1.5 rounded-lg bg-cta text-cta-ink font-semibold hover:bg-cta-hover whitespace-nowrap self-end sm:self-auto"
        >
          Show {filteredCount} switches
        </button>
      </div>
    </div>
  );
}
