import { useState } from 'react';
import { ChevronDown, FlaskConical } from 'lucide-react';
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
    <div className="space-y-1 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-[11px] min-w-0">
        <span className="text-muted min-w-0">{label}</span>
        <span className="font-mono text-[10px] text-amber-accent leading-snug min-w-0 break-words">{map[value]?.spec}</span>
      </div>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full max-w-full min-w-0 truncate px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded-lg text-ink focus:outline-none focus:border-amber-accent"
      >
        {(Object.entries(map) as Array<[T, { label: string; spec: string }]>).map(([id, item]) => (
          <option key={id} value={id}>{item.label} ({item.spec})</option>
        ))}
      </select>
    </div>
  );
}

interface ModulatorOverkillLabProps {
  mods: ModRackState;
  defaultExpanded?: boolean;
  onChange: (next: ModRackState) => void;
}

export function ModulatorOverkillLab({ mods, defaultExpanded = false, onChange }: ModulatorOverkillLabProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const ov = resolveOverkillMods(mods);

  return (
    <div className={`rounded-xl border border-amber-mid/40 bg-canvas/50 min-w-0 ${mods.bypassed ? 'opacity-45 pointer-events-none' : ''}`}>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left rounded-xl hover:bg-surface/60 transition-colors min-w-0"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="text-[11px] font-semibold text-amber-accent uppercase tracking-wider flex items-center gap-1.5 min-w-0">
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span className="break-words">Enthusiast Chemistry &amp; Brand Lab</span>
          </div>
          {!expanded && (
            <div className="text-[11px] text-muted truncate">
              {ov.lube.label} · {ov.foam.label} · {ov.tape.label}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="font-mono text-[10px] text-subtle"
            title="Playful enthusiast chemistry presets — deterministic DSP simulation, not lab-certified acoustic measurements."
          >
            DEEP SIM
          </span>
          <ChevronDown className={`w-4 h-4 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {expanded && (
        <div className="space-y-2.5 px-3 pb-3 pt-2.5 border-t border-amber-mid/30 min-w-0">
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

          <div className="p-2 rounded-lg bg-canvas border border-amber-mid/35 font-mono text-[10px] tabular-nums text-muted grid grid-cols-1 min-[340px]:grid-cols-2 gap-x-3 gap-y-1 min-w-0">
            <span className="min-w-0 break-words">Pad Resonance: <strong className="text-amber-accent">{ov.foam.freqHz}Hz</strong></span>
            <span className="min-w-0 break-words">Tape Peak: <strong className="text-amber-tint">{ov.tape.freqHz}Hz</strong></span>
            <span className="min-w-0 break-words">Wet Decay: <strong className="text-ink">{Math.round(ov.dampener.wetMult * 100)}%</strong></span>
            <span className="min-w-0 break-words">Up-Snap: <strong className="text-ink">{ov.springArch.upPitchMult.toFixed(2)}×</strong></span>
          </div>
        </div>
      )}
    </div>
  );
}
