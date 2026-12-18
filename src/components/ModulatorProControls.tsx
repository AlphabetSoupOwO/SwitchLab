import type { ModRackState, MountStyle, StabTuning } from '../types/switch';

const MOUNTS: Array<{ id: MountStyle; label: string }> = [
  { id: 'gasket', label: 'Gasket' },
  { id: 'o-ring', label: 'O-Ring' },
  { id: 'top', label: 'Top' },
  { id: 'tray', label: 'Tray' },
];

const SPRINGS: Array<number | null> = [null, 45, 55, 62, 67, 72];

const STABS: Array<{ id: StabTuning; label: string }> = [
  { id: 'rattle', label: 'Rattle' },
  { id: 'factory', label: 'Factory' },
  { id: 'tuned', label: 'Tuned' },
];

export function ModulatorProControls({
  mods,
  onChange,
  onTestSpacebar,
}: {
  mods: ModRackState;
  onChange: (next: ModRackState) => void;
  onTestSpacebar?: () => void;
}) {
  return (
    <div className={`space-y-3.5 pt-2 border-t border-line min-w-0 ${mods.bypassed ? 'opacity-45 pointer-events-none' : ''}`}>
      <div className="space-y-1.5 min-w-0">
        <span className="text-xs text-ink-3 block">Case Mounting</span>
        <div className="grid grid-cols-2 min-[340px]:grid-cols-4 gap-1 p-0.5 rounded-lg bg-canvas border border-line min-w-0">
          {MOUNTS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ ...mods, mountStyle: m.id })}
              className={`min-w-0 px-1.5 py-2 sm:py-1 text-xs rounded-md transition-colors truncate ${
                mods.mountStyle === m.id
                  ? 'bg-amber-soft text-amber-tint font-semibold border border-amber-mid'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
          <span className="text-ink-3">Spring Weight Swap</span>
          <span className="font-mono text-[11px] text-amber-accent font-medium shrink-0">
            {mods.springSwapWeight ? `${mods.springSwapWeight}gf` : 'Stock'}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-1 p-0.5 rounded-lg bg-canvas border border-line min-w-0">
          {SPRINGS.map((w) => (
            <button
              key={w ?? 'stock'}
              type="button"
              onClick={() => onChange({ ...mods, springSwapWeight: w })}
              className={`min-w-0 px-1 py-2 sm:py-1.5 text-[11px] font-mono rounded-md transition-colors truncate ${
                mods.springSwapWeight === w
                  ? 'bg-amber-soft text-amber-tint font-semibold border border-amber-mid'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {w ? `${w}g` : 'Stk'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs min-w-0">
          <span className="text-ink-3">Stabilizer Tuning</span>
          {onTestSpacebar && (
            <button
              type="button"
              onClick={onTestSpacebar}
              className="text-[11px] font-medium text-amber-accent hover:opacity-80 whitespace-nowrap py-1 shrink-0"
            >
              Test Spacebar
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-canvas border border-line min-w-0">
          {STABS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChange({ ...mods, stabTuning: s.id })}
              className={`min-w-0 px-1.5 py-2 sm:py-1 text-xs rounded-md transition-colors truncate ${
                mods.stabTuning === s.id
                  ? 'bg-amber-soft text-amber-tint font-semibold border border-amber-mid'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
