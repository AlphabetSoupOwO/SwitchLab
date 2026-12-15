import { Eye, Filter, Layers, SearchCheck } from 'lucide-react';

interface AdvancedDuplicateBarProps {
  rawCount: number;
  uniqueCount: number;
  culledCount: number;
  clusterCount: number;
  culledOnly: boolean;
  showRawUnculled: boolean;
  onToggleCulledOnly: () => void;
  onToggleShowRaw: () => void;
  onOpenAudit: () => void;
}

export function AdvancedDuplicateBar({
  rawCount,
  uniqueCount,
  culledCount,
  clusterCount,
  culledOnly,
  showRawUnculled,
  onToggleCulledOnly,
  onToggleShowRaw,
  onOpenAudit,
}: AdvancedDuplicateBarProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg bg-surface border border-[#0E7490]/40 dark:border-[#06B6D4]/35 text-xs">
      <div className="flex items-center gap-2 min-w-0">
        <Layers className="w-4 h-4 text-cyan-accent shrink-0" />
        <span className="text-ink-2 leading-snug">
          <strong className="text-cyan-accent font-mono tabular-nums">{culledCount}</strong> obvious duplicates auto-culled across{' '}
          <strong className="font-mono tabular-nums text-ink">{clusterCount}</strong> clusters{' '}
          <span className="text-muted font-mono tabular-nums">({uniqueCount} unique / {rawCount} raw)</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenAudit}
          className="px-2.5 py-1.5 rounded border border-[#0E7490]/50 dark:border-[#06B6D4]/45 bg-cyan-soft text-cyan-tint font-semibold hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
        >
          <SearchCheck className="w-3.5 h-3.5" />
          Check Duplicates
        </button>

        {clusterCount > 0 && !showRawUnculled && (
          <button
            type="button"
            onClick={onToggleCulledOnly}
            className={`px-2.5 py-1.5 rounded border font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              culledOnly
                ? 'border-[#B45309]/60 dark:border-[#F59E0B]/60 bg-amber-soft text-amber-tint font-semibold'
                : 'border-line-strong bg-canvas text-ink-3 hover:text-ink'
            }`}
          >
            <Filter className="w-3 h-3" />
            Culled Clusters ({clusterCount})
          </button>
        )}

        {culledCount > 0 && (
          <button
            type="button"
            onClick={onToggleShowRaw}
            className={`px-2.5 py-1.5 rounded border font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              showRawUnculled
                ? 'border-rose-500/55 bg-rose-soft text-rose-accent font-semibold'
                : 'border-line-strong bg-canvas text-ink-3 hover:text-ink'
            }`}
          >
            <Eye className="w-3 h-3" />
            {showRawUnculled ? 'Showing Raw Unculled' : 'Show Raw Unculled'}
          </button>
        )}
      </div>
    </div>
  );
}
