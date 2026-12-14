import { FlaskConical } from 'lucide-react';
import {
  CASE_DAMPENERS, FILM_VARIANTS, FOAM_VARIANTS, LUBE_COMPOUNDS,
  SPRING_ARCHS, SPRING_OILS, STAB_MOD_DETAILS, TAPE_VARIANTS, resolveOverkillMods,
} from '../data/advancedModCatalog';
import type { ModRackState } from '../types/switch';

function VariantSelect<T extends string>({
  label, value, map, onChange,
}: {
  label: string;
  value: T;
  map: Record<T, { label: string; spec: string }>;
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px]">
        <span className="text-muted">{label}</span>
        <span className="font-mono text-[10px] text-cyan-accent leading-snug">{map[value]?.spec}</span>
      </div>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded text-ink focus:outline-none focus:border-[#06B6D4]"
      >
        {(Object.entries(map) as Array<[T, { label: string; spec: string }]>).map(([id, item]) => (
          <option key={id} value={id}>{item.label} ({item.spec})</option>
        ))}
      </select>
    </div>
  );
}

export function ModulatorOverkillLab({ mods, onChange }: { mods: ModRackState; onChange: (next: ModRackState) => void }) {
  const ov = resolveOverkillMods(mods);

  return (
    <div className={`space-y-2.5 pt-2.5 border-t border-[#06B6D4]/25 ${mods.bypassed ? 'opacity-45 pointer-events-none' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-cyan-accent uppercase tracking-wider flex items-center gap-1.5">
          <FlaskConical className="w-3.5 h-3.5" /> Enthusiast Chemistry &amp; Brand Lab
        </span>
        <span className="font-mono text-[10px] text-subtle">OVERKILL</span>
      </div>

      <VariantSelect
        label="Stem & Rail Lubricant"
        value={mods.lubeCompound || 'krytox-205g0'}
        map={LUBE_COMPOUNDS}
        onChange={(lubeCompound) => onChange({ ...mods, lubeCompound })}
      />
      <VariantSelect
        label="Spring Oil Chemistry"
        value={mods.springOil || 'none'}
        map={SPRING_OILS}
        onChange={(springOil) => onChange({ ...mods, springOil })}
      />
      <VariantSelect
        label="Spring Coil Architecture"
        value={mods.springArchitecture || 'stock-14mm'}
        map={SPRING_ARCHS}
        onChange={(springArchitecture) => onChange({ ...mods, springArchitecture })}
      />
      <VariantSelect
        label="Switch Film Brand & Gauge"
        value={mods.filmVariant || 'deskeys-poron-03'}
        map={FILM_VARIANTS}
        onChange={(filmVariant) => onChange({ ...mods, switchFilm: true, filmVariant })}
      />
      <VariantSelect
        label="Switch Pad / Sheet Polymer"
        value={mods.foamVariant || 'pe-sheet-05'}
        map={FOAM_VARIANTS}
        onChange={(foamVariant) => onChange({ ...mods, foamVariant })}
      />
      <VariantSelect
        label="Case Dampener Chemistry"
        value={mods.caseDampenerVariant || 'poron-le20'}
        map={CASE_DAMPENERS}
        onChange={(caseDampenerVariant) => onChange({ ...mods, caseDampenerVariant })}
      />
      <VariantSelect
        label="Tempest Tape Substrate"
        value={mods.tapeVariant || 'blue-2090'}
        map={TAPE_VARIANTS}
        onChange={(tapeVariant) => onChange({ ...mods, tapeVariant })}
      />
      <VariantSelect
        label="Stabilizer Wire & Housing Blend"
        value={mods.stabModDetail || 'stock-wire'}
        map={STAB_MOD_DETAILS}
        onChange={(stabModDetail) => onChange({ ...mods, stabModDetail })}
      />

      <div className="p-2 rounded bg-canvas border border-[#06B6D4]/25 font-mono text-[10px] tabular-nums text-muted grid grid-cols-2 gap-x-3 gap-y-0.5">
        <span>Pad Resonance: <strong className="text-amber-accent">{ov.foam.freqHz}Hz</strong></span>
        <span>Tape Peak: <strong className="text-cyan-accent">{ov.tape.freqHz}Hz</strong></span>
        <span>Wet Decay: <strong className="text-ink">{Math.round(ov.dampener.wetMult * 100)}%</strong></span>
        <span>Up-Snap: <strong className="text-ink">{ov.springArch.upPitchMult.toFixed(2)}×</strong></span>
      </div>
    </div>
  );
}
