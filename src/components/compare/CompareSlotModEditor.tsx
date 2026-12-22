import { useState } from 'react';
import { AudioLines, ChevronDown, FileText, RotateCcw, Sliders, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from '../../data/switches';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor } from '../../utils/compareSlots';
import { AcousticPhaseRibbon } from '../AcousticPhaseRibbon';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { GlideSheet } from '../GlideSheet';
import { ModulatorRack } from '../ModulatorRack';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { SwitchStemVisualizer } from '../SwitchStemVisualizer';

interface CompareSlotModEditorProps {
  slotLabel: string;
  accent: string;
  sw: SwitchProfile;
  effectiveProvider?: ProviderSample;
  globalMods: ModRackState;
  modsOverride: ModRackState | null;
  modSummary: string;
  savedPresets: SavedModPreset[];
  showCostPredictor?: boolean;
  onChangeModsOverride: (next: ModRackState | null) => void;
  onAudition: () => void;
  onTypingBurst?: () => void;
  onSavePreset?: (name: string, modsOverride?: ModRackState) => void;
  onDeletePreset?: (id: string) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
  onOpenDetails?: () => void;
  detailsTooltip?: string;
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
  slotLabel,
  accent,
  sw,
  effectiveProvider,
  globalMods,
  modsOverride,
  modSummary,
  savedPresets,
  showCostPredictor = false,
  onChangeModsOverride,
  onAudition,
  onTypingBurst,
  onSavePreset,
  onDeletePreset,
  onOpenVisualGuide,
  onOpenDetails,
  detailsTooltip,
}: CompareSlotModEditorProps) {
  const [open, setOpen] = useState(false);
  const [showMobileMonitors, setShowMobileMonitors] = useState(false);
  const isDark = useIsDarkTheme();
  const slotColor = getReadableSlotColor(accent, isDark);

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

  const headerContent = (
    <div className="space-y-2.5">
      <div className="flex items-start gap-3 min-w-0">
        <div className="p-1.5 rounded-lg bg-canvas border border-line shrink-0">
          <SwitchGlyph sw={sw} size={42} detailed />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-ink">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: slotColor }} aria-hidden="true" />
              SLOT {slotLabel} TUNER
            </span>
            <span className="text-muted">· {sw.brand}</span>
            <span className="font-mono text-amber-accent">· {modSummary}</span>
            <ProvenanceBadge
              kind="modeled"
              label={activeSlotMods.bypassed ? 'Stock · Ref / DSP' : 'Simulated · RBJ DSP'}
              title={
                activeSlotMods.bypassed
                  ? 'Mods are bypassed. Playback uses the selected recording rig when available, or SwitchLab Physical DSP.'
                  : 'All lube, foam, tape, plate, mount, film, and spring-swap settings are simulated via real-time RBJ biquad DSP — not lab recordings.'
              }
              showIcon={false}
            />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-ink leading-snug mt-0.5 break-words">{sw.name}</h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => onChangeModsOverride({ ...globalMods, bypassed: false })}
          className="px-2.5 py-1.5 rounded-lg border border-line bg-canvas text-ink-3 hover:text-ink hover:border-line-strong whitespace-nowrap"
        >
          Copy Global Mods
        </button>
        <button
          type="button"
          onClick={() => onChangeModsOverride(null)}
          className={`px-2.5 py-1.5 rounded-lg border whitespace-nowrap ${
            !modsOverride
              ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
              : 'border-line bg-canvas text-ink-3 hover:text-ink hover:border-line-strong'
          }`}
        >
          <RotateCcw className="w-3 h-3 inline mr-1" />
          Follow Global
        </button>
      </div>
    </div>
  );

  const footerContent = (
    <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={onAudition}
          className="px-3 sm:px-4 py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center gap-1.5 whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Play {slotLabel}</span>
          <span className="hidden sm:inline">Play Slot {slotLabel}</span>
        </button>
        {onTypingBurst && (
          <button
            type="button"
            onClick={onTypingBurst}
            className="px-2.5 sm:px-3 py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink-2 hover:text-ink flex items-center gap-1.5 whitespace-nowrap"
          >
            <AudioLines className="w-3.5 h-3.5 shrink-0" />
            Burst
          </button>
        )}
        <button
          type="button"
          onClick={() => acousticEngine.playAuditionCycle(sw, activeSlotMods, effectiveProvider, 'space')}
          className="px-2.5 sm:px-3 py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-ink-3 hover:text-ink whitespace-nowrap"
        >
          <span className="sm:hidden">Space</span>
          <span className="hidden sm:inline">Spacebar</span>
        </button>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="px-3 sm:px-4 py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-accent whitespace-nowrap shrink-0"
      >
        Done
      </button>
    </div>
  );

  const compactModLabel = !modsOverride
    ? 'Global Rack'
    : modsOverride.bypassed
      ? 'Stock'
      : modSummary;

  return (
    <div className="space-y-1 min-w-0">
      <div className="flex items-center justify-between gap-2 text-[11px] min-w-0">
        <span className="text-muted shrink-0">Mod Setup</span>
        <span
          title={modSummary}
          className={`font-mono text-[10px] leading-tight truncate min-w-0 max-w-[165px] ${modsOverride ? '' : 'text-subtle'}`}
          style={modsOverride ? { color: slotColor } : undefined}
        >
          {compactModLabel}
        </span>
      </div>

      <select
        aria-label={`Mod setup for Slot ${slotLabel}`}
        value={selectValue}
        onChange={(e) => handleSelectChange(e.target.value)}
        className="w-full max-w-full min-w-0 h-9 sm:h-8 px-2.5 text-base sm:text-xs bg-canvas border border-line rounded-lg text-ink-2 truncate"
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

      <div className="flex items-center gap-1.5 pt-0.5 min-w-0">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`flex-1 h-9 sm:h-8 px-2.5 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
            modsOverride ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold' : 'border-line bg-canvas text-ink-2 hover:border-line-strong hover:text-ink'
          }`}
        >
          <Sliders className="w-3 h-3 shrink-0" />
          Tune
        </button>

        {onOpenDetails && (
          <button
            type="button"
            onClick={onOpenDetails}
            title={detailsTooltip || `Full notes, materials & caveats for ${sw.name}`}
            aria-label={`Notes and details for ${sw.name}`}
            className="flex-1 h-9 sm:h-8 px-2.5 text-xs font-medium rounded-lg border border-line bg-canvas text-muted hover:border-line-strong hover:text-ink flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <FileText className="w-3 h-3 shrink-0" />
            Details
          </button>
        )}
      </div>

      {open && (
        <GlideSheet
          open={open}
          onClose={() => setOpen(false)}
          layout="center"
          maxWidthClass="max-w-5xl"
          independentColumns
          ariaLabel={`Tune Slot ${slotLabel} — ${sw.name}`}
          headerContent={headerContent}
          footerContent={footerContent}
        >
          <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-5 lg:overflow-hidden">
            <div className="lg:hidden">
              <button
                type="button"
                aria-expanded={showMobileMonitors}
                onClick={() => setShowMobileMonitors((v) => !v)}
                className="w-full px-3 py-2 rounded-lg border border-line bg-canvas text-xs font-medium text-ink-2 flex items-center justify-between gap-2"
              >
                <span className="truncate">
                  {showMobileMonitors ? 'Hide Stem Cross-Section & Live Spectrum' : 'Show Stem Cross-Section & Live Spectrum'}
                </span>
                <ChevronDown className={`w-4 h-4 text-muted shrink-0 transition-transform ${showMobileMonitors ? 'rotate-180' : ''}`} />
              </button>
            </div>
            <div className={`${showMobileMonitors ? 'flex' : 'hidden lg:flex'} lg:col-span-5 lg:h-full lg:min-h-0 lg:overflow-y-auto studio-scroll lg:pr-2 lg:border-r lg:border-line-soft flex-col gap-3 min-w-0`}>
              <div className="shrink-0">
                <SwitchStemVisualizer
                  compact
                  sw={sw}
                  onPressDown={() => acousticEngine.triggerDownstroke(sw, activeSlotMods, effectiveProvider, 'alpha')}
                  onPressUp={() => acousticEngine.triggerUpstroke(sw, activeSlotMods, effectiveProvider, 'alpha')}
                />
              </div>
              <div className="shrink-0">
                <AcousticPhaseRibbon sw={sw} onOpenVisualGuide={onOpenVisualGuide} />
              </div>
            </div>
            <div className="lg:col-span-7 lg:h-full lg:min-h-0 lg:overflow-y-auto studio-scroll lg:pr-1.5 min-w-0">
              <ModulatorRack
                variant="sheet"
                activeSwitch={sw}
                mods={activeSlotMods}
                complexity="advanced"
                showCostPredictor={showCostPredictor}
                onChange={(next) => onChangeModsOverride(next)}
                savedPresets={savedPresets}
                onSavePreset={(name) => onSavePreset?.(name, activeSlotMods)}
                onDeletePreset={onDeletePreset || (() => {})}
                onTestSound={onAudition}
                onTestSpacebar={() => acousticEngine.playAuditionCycle(sw, activeSlotMods, effectiveProvider, 'space')}
                onOpenVisualGuide={onOpenVisualGuide}
              />
            </div>
          </div>
        </GlideSheet>
      )}
    </div>
  );
}
