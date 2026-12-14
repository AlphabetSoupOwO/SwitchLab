import type { CaseDampenerVariant, FoamVariant, ModRackState, SpringOilVariant } from '../types/switch';

const PAD_OPTIONS: Array<{ id: FoamVariant; label: string }> = [
  { id: 'pe-sheet-05', label: 'PE Sheet' },
  { id: 'ixpe-05', label: 'IXPE' },
  { id: 'poron-le20-03', label: 'Poron' },
  { id: 'eva-pad-05', label: 'EVA' },
];

const DAMPENER_OPTIONS: Array<{ id: CaseDampenerVariant; label: string }> = [
  { id: 'poron-le20', label: 'Poron' },
  { id: 'silicone-20a', label: 'Silicone' },
  { id: 'polyfil', label: 'Poly-Fil' },
  { id: 'kilmat-butyl', label: 'Kilmat' },
];

export function ModulatorStudioExtras({ mods, onChange }: { mods: ModRackState; onChange: (next: ModRackState) => void }) {
  const springLubed = (mods.springOil || 'none') !== 'none';
  const curPad = mods.foamVariant || 'pe-sheet-05';
  const curDamp = mods.caseDampenerVariant || 'poron-le20';

  return (
    <div className={`space-y-3 pt-2 border-t border-line ${mods.bypassed ? 'opacity-45 pointer-events-none' : ''}`}>
      <div className="text-[11px] font-semibold text-amber-accent uppercase tracking-wider">Studio Popular Mods</div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-ink-3">Force-Break Case Mod</span>
        <button
          type="button"
          onClick={() => onChange({ ...mods, forceBreakMod: !mods.forceBreakMod })}
          className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
            mods.forceBreakMod ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-amber-tint font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
          }`}
        >
          {mods.forceBreakMod ? 'Applied (Zero Ring)' : 'Off'}
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-ink-3">Spring Bag-Lube (105)</span>
        <button
          type="button"
          onClick={() => onChange({ ...mods, springOil: (springLubed ? 'none' : 'krytox-105') as SpringOilVariant })}
          className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
            springLubed ? 'border-[#06B6D4]/60 bg-[#06B6D4]/15 text-cyan-tint font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
          }`}
        >
          {springLubed ? 'Bag-Lubed' : 'Dry Coils'}
        </button>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs text-ink-3 block">PCB Switch Pad Style</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1 p-0.5 rounded bg-canvas border border-line">
          {PAD_OPTIONS.map((opt) => (
            <button
              key={opt.id} type="button" onClick={() => onChange({ ...mods, foamVariant: opt.id })}
              className={`py-2 sm:py-1.5 text-[11px] rounded transition-colors whitespace-nowrap ${
                curPad === opt.id ? 'bg-panel text-amber-accent font-semibold border border-[#F59E0B]/45' : 'text-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs text-ink-3 block">Case Fill Material</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1 p-0.5 rounded bg-canvas border border-line">
          {DAMPENER_OPTIONS.map((opt) => (
            <button
              key={opt.id} type="button" onClick={() => onChange({ ...mods, caseDampenerVariant: opt.id })}
              className={`py-2 sm:py-1.5 text-[11px] rounded transition-colors whitespace-nowrap ${
                curDamp === opt.id ? 'bg-panel text-cyan-accent font-semibold border border-[#06B6D4]/45' : 'text-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
