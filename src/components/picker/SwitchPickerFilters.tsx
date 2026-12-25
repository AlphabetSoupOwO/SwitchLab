import { Search, X } from 'lucide-react';
import type { SoundProfile, SwitchProfile, SwitchType } from '../../types/switch';
import { QuarantineBadge } from '../QuarantineBadge';

export type PickerSortOption = 'featured' | 'weight-light' | 'weight-heavy' | 'pitch-low';

const TYPE_TABS: Array<{ id: SwitchType | 'all'; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'linear', label: 'Linear' },
  { id: 'tactile', label: 'Tactile' },
  { id: 'clicky', label: 'Clicky' },
  { id: 'silent', label: 'Silent' },
];

const SOUND_FILTERS: Array<{ id: SoundProfile | 'all'; label: string }> = [
  { id: 'all', label: 'All Sounds' },
  { id: 'thock', label: 'Thock' },
  { id: 'clack', label: 'Clack' },
  { id: 'marbly', label: 'Marbly' },
  { id: 'creamy', label: 'Creamy' },
  { id: 'muted', label: 'Muted' },
  { id: 'crisp', label: 'Crisp' },
];

interface SwitchPickerFiltersProps {
  switches: SwitchProfile[];
  query: string;
  typeFilter: SwitchType | 'all';
  soundFilter: SoundProfile | 'all';
  sortBy: PickerSortOption;
  filteredCount: number;
  quarantinedCount?: number;
  onQueryChange: (val: string) => void;
  onTypeChange: (val: SwitchType | 'all') => void;
  onSoundChange: (val: SoundProfile | 'all') => void;
  onSortChange: (val: PickerSortOption) => void;
}

export function SwitchPickerFilters({
  switches,
  query,
  typeFilter,
  soundFilter,
  sortBy,
  filteredCount,
  quarantinedCount = 0,
  onQueryChange,
  onTypeChange,
  onSoundChange,
  onSortChange,
}: SwitchPickerFiltersProps) {
  return (
    <div className="space-y-2 sm:space-y-3 pb-2 sm:pb-3 border-b border-line min-w-0">
      <div className="flex flex-col sm:flex-row gap-2 min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search switch name, brand, or housing..."
            className="w-full min-w-0 pl-8 pr-8 py-2 text-base sm:text-xs bg-canvas border border-line-strong rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-subtle hover:text-ink"
            >
              <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          )}
        </div>

        <select
          aria-label="Sort switches"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as PickerSortOption)}
          className="w-full sm:w-auto max-w-full min-w-0 px-3 py-2 text-base sm:text-xs bg-canvas border border-line-strong rounded-lg text-ink-3 focus:outline-none focus:border-amber-accent"
        >
          <option value="featured">Sort: Default Order</option>
          <option value="weight-light">Sort: Lightest → Heaviest</option>
          <option value="weight-heavy">Sort: Heaviest → Lightest</option>
          <option value="pitch-low">Sort: Deepest Pitch First</option>
        </select>
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-canvas border border-line overflow-x-auto no-scrollbar sm:flex-wrap max-w-full">
          {TYPE_TABS.map((tab) => {
            const count = tab.id === 'all' ? switches.length : switches.filter((s) => s.type === tab.id).length;
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTypeChange(tab.id)}
                className={`px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums shrink-0 ${
                  active ? 'bg-cta text-cta-ink font-semibold' : 'text-muted hover:text-ink'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap max-w-full pb-0.5 sm:pb-0">
          {SOUND_FILTERS.map((sf) => (
            <button
              key={sf.id}
              type="button"
              onClick={() => onSoundChange(sf.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                soundFilter === sf.id
                  ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                  : 'border-line bg-canvas text-muted hover:text-ink'
              }`}
            >
              {sf.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-subtle tabular-nums">
        <span>Showing {filteredCount} of {switches.length} switches</span>
        {quarantinedCount > 0 && (
          <QuarantineBadge
            count={quarantinedCount}
            detail={query.trim().length > 0
              ? `${quarantinedCount} quarantined shown in search (DSP-first playback).`
              : `${quarantinedCount} quarantined excluded from browsing (searchable by name).`}
          />
        )}
      </div>
    </div>
  );
}
