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
    <div className={`space-y-3.5 pt-2 border-t border-line ${mods.bypassed ? 'opacity-45 pointer-events-none' : ''}`}>
      <div className="space-y-1.5">
        <span className="text-xs text-ink-3 block">Case Mounting</span>
        <div className="grid grid-cols-4 gap-1 p-0.5 rounded bg-canvas border border-line">
          {MOUNTS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange({ ...mods, mountStyle: m.id })}
              className={`py-2 sm:py-1 text-xs rounded transition-colors whitespace-nowrap ${
                mods.mountStyle === m.id
                  ? 'bg-panel text-amber-accent font-semibold border border-[#F59E0B]/45'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-ink-3">Spring Weight Swap</span>
          <span className="font-mono text-[11px] text-cyan-accent font-medium">
            {mods.springSwapWeight ? `${mods.springSwapWeight}gf` : 'Stock'}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-1 p-0.5 rounded bg-canvas border border-line">
          {SPRINGS.map((w) => (
            <button
              key={w ?? 'stock'}
              type="button"
              onClick={() => onChange({ ...mods, springSwapWeight: w })}
              className={`py-2 sm:py-1.5 text-[11px] font-mono rounded transition-colors whitespace-nowrap ${
                mods.springSwapWeight === w
                  ? 'bg-panel text-cyan-accent font-semibold border border-[#06B6D4]/45'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {w ? `${w}g` : 'Stk'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-ink-3">Stabilizer Tuning</span>
          {onTestSpacebar && (
            <button
              type="button"
              onClick={onTestSpacebar}
              className="text-[11px] font-medium text-amber-accent hover:opacity-80 whitespace-nowrap py-1"
            >
              Test Spacebar
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded bg-canvas border border-line">
          {STABS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChange({ ...mods, stabTuning: s.id })}
              className={`py-2 sm:py-1 text-xs rounded transition-colors whitespace-nowrap ${
                mods.stabTuning === s.id
                  ? 'bg-panel text-amber-accent font-semibold border border-[#F59E0B]/45'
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
