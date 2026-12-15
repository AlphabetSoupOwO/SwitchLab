import { useState } from 'react';
import { ChevronDown, ChevronUp, Sliders } from 'lucide-react';
import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from '../../data/switches';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, SavedModPreset } from '../../types/switch';
import { getReadableSlotColor } from '../../utils/compareSlots';
import { ModulatorDspControls } from '../ModulatorDspControls';
import { ModulatorOverkillLab } from '../ModulatorOverkillLab';
import { ModulatorProControls } from '../ModulatorProControls';
import { ModulatorStudioExtras } from '../ModulatorStudioExtras';

interface CompareSlotModEditorProps {
  slotLabel: string;
  accent: string;
  isAdvanced?: boolean;
  globalMods: ModRackState;
  modsOverride: ModRackState | null;
  modSummary: string;
  savedPresets: SavedModPreset[];
  onChangeModsOverride: (next: ModRackState | null) => void;
}

function modsEqual(a: ModRackState, b: ModRackState): boolean {
  return (
    a.bypassed === b.bypassed && a.peFoam === b.peFoam && a.lube205g0 === b.lube205g0 &&
    a.tapeMod === b.tapeMod && a.switchFilm === b.switchFilm && a.caseFoam === b.caseFoam &&
    a.plateMaterial === b.plateMaterial && a.keycapProfile === b.keycapProfile &&
    a.mountStyle === b.mountStyle && a.springSwapWeight === b.springSwapWeight &&
    a.stabTuning === b.stabTuning && Boolean(a.forceBreakMod) === Boolean(b.forceBreakMod) &&
    (a.springOil || 'none') === (b.springOil || 'none') &&
    (a.foamVariant || 'pe-sheet-05') === (b.foamVariant || 'pe-sheet-05') &&
    (a.lubeCompound || 'krytox-205g0') === (b.lubeCompound || 'krytox-205g0') &&
    (a.filmVariant || 'deskeys-poron-03') === (b.filmVariant || 'deskeys-poron-03') &&
    (a.caseDampenerVariant || 'poron-le20') === (b.caseDampenerVariant || 'poron-le20') &&
    (a.tapeVariant || 'blue-2090') === (b.tapeVariant || 'blue-2090') &&
    (a.springArchitecture || 'stock-14mm') === (b.springArchitecture || 'stock-14mm') &&
    (a.stabModDetail || 'stock-wire') === (b.stabModDetail || 'stock-wire')
  );
}

export function CompareSlotModEditor({
  slotLabel, accent, isAdvanced, globalMods, modsOverride, modSummary, savedPresets, onChangeModsOverride,
}: CompareSlotModEditorProps) {
  const [open, setOpen] = useState(false);
  const isDark = useIsDarkTheme();

  const selectValue = (() => {
    if (!modsOverride) return '__global__';
    if (modsOverride.bypassed) return '__stock__';
    const builtIn = BUILT_IN_MOD_PRESETS.find((p) => modsEqual(modsOverride, p.mods));
    if (builtIn) return `preset:${builtIn.id}`;
    const saved = savedPresets.find((p) => modsEqual(modsOverride, p.mods));
    if (saved) return `saved:${saved.id}`;
    return '__custom__';
  })();

  const handleSelectChange = (val: string) => {
    if (val === '__global__') return onChangeModsOverride(null);
    if (val === '__stock__') return onChangeModsOverride({ ...DEFAULT_MOD_RACK, bypassed: true });
    if (val.startsWith('preset:')) {
      const found = BUILT_IN_MOD_PRESETS.find((p) => p.id === val.slice(7));
      if (found) return onChangeModsOverride({ ...found.mods });
    }
    if (val.startsWith('saved:')) {
      const found = savedPresets.find((p) => p.id === val.slice(6));
      if (found) return onChangeModsOverride({ ...found.mods });
    }
  };

  const activeSlotMods = modsOverride || globalMods;
  const editableMods = activeSlotMods.bypassed ? { ...activeSlotMods, bypassed: false } : activeSlotMods;

  return (
    <div className="space-y-1.5 pt-2 border-t border-line-soft">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-muted">Mod Setup ({slotLabel})</span>
        <span
          className={`font-mono leading-snug ${modsOverride ? '' : 'text-muted'}`}
          style={modsOverride ? { color: getReadableSlotColor(accent, isDark) } : undefined}
        >
          {modSummary}
        </span>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 min-w-0">
        <select
          aria-label={`Mod setup for Slot ${slotLabel}`} value={selectValue} onChange={(e) => handleSelectChange(e.target.value)}
          className="w-full sm:w-auto sm:flex-1 max-w-full min-w-0 px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded text-ink-3 truncate"
        >
          <option value="__global__">Follow Global Sound Modulator</option>
          <option value="__stock__">Stock (Unmodded / Bypassed)</option>
          {BUILT_IN_MOD_PRESETS.filter((p) => !p.mods.bypassed).map((p) => (
            <option key={p.id} value={`preset:${p.id}`}>{p.name}</option>
          ))}
          {savedPresets.map((p) => (
            <option key={p.id} value={`saved:${p.id}`}>Saved: {p.name}</option>
          ))}
          {selectValue === '__custom__' && <option value="__custom__">Custom Slot Mods</option>}
        </select>

        <button
          type="button" onClick={() => setOpen((p) => !p)}
          className={`px-3 sm:px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
            open ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint' : 'border-line bg-canvas text-ink-3 hover:border-line-strong'
          }`}
        >
          <Sliders className="w-3 h-3 shrink-0" /> Tune {open ? <ChevronUp className="w-3 h-3 shrink-0" /> : <ChevronDown className="w-3 h-3 shrink-0" />}
        </button>
      </div>

      {open && (
        <div className="p-3 rounded-md bg-canvas border border-line space-y-3 mt-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line text-[11px]">
            <span className="font-medium text-ink-3">Slot {slotLabel} Independent Mods</span>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => onChangeModsOverride({ ...globalMods, bypassed: false })} className="px-2.5 py-1 sm:px-2 sm:py-0.5 rounded border border-line-strong text-muted hover:text-ink">Copy Global</button>
              <button type="button" onClick={() => onChangeModsOverride(null)} className="px-2.5 py-1 sm:px-2 sm:py-0.5 rounded border border-line-strong text-muted hover:text-ink">Use Global</button>
            </div>
          </div>
          <ModulatorDspControls mods={editableMods} onChange={(next) => onChangeModsOverride({ ...next, bypassed: false })} />
          <ModulatorProControls mods={editableMods} onChange={(next) => onChangeModsOverride({ ...next, bypassed: false })} />
          <ModulatorStudioExtras mods={editableMods} onChange={(next) => onChangeModsOverride({ ...next, bypassed: false })} />
          {isAdvanced && <ModulatorOverkillLab mods={editableMods} onChange={(next) => onChangeModsOverride({ ...next, bypassed: false })} />}
        </div>
      )}
    </div>
  );
}
