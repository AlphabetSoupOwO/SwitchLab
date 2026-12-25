import { RotateCcw, X } from 'lucide-react';
import type { ActiveChipDescriptor } from '../../utils/filterOptions';

interface ActiveFilterChipsBarProps {
  chips: ActiveChipDescriptor[];
  filteredCount: number;
  totalCount: number;
  onClearAll: () => void;
}

export function ActiveFilterChipsBar({ chips, filteredCount, totalCount, onClearAll }: ActiveFilterChipsBarProps) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-xl bg-surface/80 border border-line text-xs">
      <span className="text-[11px] font-medium text-muted mr-1 whitespace-nowrap">
        Active ({chips.length}):
      </span>
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={chip.onRemove}
          aria-label={`Remove filter ${chip.group}: ${chip.label}`}
          className="pl-2 pr-1.5 py-1 sm:py-0.5 rounded-md bg-amber-soft border border-amber-mid text-amber-tint text-[11px] inline-flex items-center gap-1 hover:border-amber-accent transition-colors whitespace-nowrap"
        >
          <span className="text-amber-accent/80 font-medium">{chip.group}:</span>
          <span className="font-semibold">{chip.label}</span>
          <X className="w-3 h-3 text-amber-accent/90 shrink-0" />
        </button>
      ))}
      <div className="ml-auto flex items-center gap-2 shrink-0 pl-1">
        <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-subtle whitespace-nowrap">
          {filteredCount} of {totalCount}
        </span>
        <button
          type="button"
          onClick={onClearAll}
          className="px-2 py-1 sm:py-0.5 rounded-md border border-line bg-canvas text-[11px] font-medium text-muted hover:text-ink hover:border-line-strong inline-flex items-center gap-1 whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          Clear all
        </button>
      </div>
    </div>
  );
}
