import { Columns2, GitBranch } from 'lucide-react';

export type CompareLabMode = 'grid' | 'bracket';

interface CompareModeToggleProps {
  mode: CompareLabMode;
  hasActiveBracket?: boolean;
  onChange: (next: CompareLabMode) => void;
}

export function CompareModeToggle({ mode, hasActiveBracket = false, onChange }: CompareModeToggleProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div
        role="tablist"
        aria-label="Compare Lab mode"
        className="inline-flex p-1 rounded-xl border border-line bg-surface gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'grid'}
          onClick={() => onChange('grid')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            mode === 'grid'
              ? 'bg-amber-soft border border-amber-mid text-amber-tint font-semibold'
              : 'border border-transparent text-muted hover:text-ink'
          }`}
        >
          <Columns2 className="w-3.5 h-3.5 shrink-0" />
          Slot Grid (2–6)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'bracket'}
          onClick={() => onChange('bracket')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            mode === 'bracket'
              ? 'bg-amber-soft border border-amber-mid text-amber-tint font-semibold'
              : 'border border-transparent text-muted hover:text-ink'
          }`}
        >
          <GitBranch className="w-3.5 h-3.5 shrink-0" />
          <span>Bracket Shootout</span>
          {hasActiveBracket && mode !== 'bracket' && (
            <span className="text-[10px] font-mono text-amber-accent">· In Progress</span>
          )}
        </button>
      </div>

      <span className="text-[11px] text-muted hidden sm:inline">
        {mode === 'grid'
          ? 'Side-by-side comparison, charts & blind test'
          : 'Reverse-tree elimination sound-test to crown 1 winner'}
      </span>
    </div>
  );
}
