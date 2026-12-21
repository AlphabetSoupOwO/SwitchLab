import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, RotateCcw, Sliders, Volume2 } from 'lucide-react';
import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from '../data/switches';
import type { ComplexityLevel, ModRackState, SavedModPreset, SwitchProfile } from '../types/switch';
import { getActiveDspChainReadout } from '../utils/acousticTelemetry';
import { BuildCostStrip } from './BuildCostStrip';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { ModulatorDspControls } from './ModulatorDspControls';
import { ModulatorOverkillLab } from './ModulatorOverkillLab';
import { ModulatorPresetSaver } from './ModulatorPresetSaver';
import { ModulatorProControls } from './ModulatorProControls';
import { ModulatorStudioExtras } from './ModulatorStudioExtras';
import { ProvenanceBadge } from './ProvenanceBadge';

interface ModulatorRackProps {
  variant?: 'sidebar' | 'sheet';
  activeSwitch?: SwitchProfile;
  mods: ModRackState;
  complexity: ComplexityLevel;
  showCostPredictor?: boolean;
  onChange: (next: ModRackState) => void;
  savedPresets: SavedModPreset[];
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onTestSound: () => void;
  onTestSpacebar?: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function ModulatorRack({
  variant = 'sidebar',
  activeSwitch,
  mods,
  complexity,
  showCostPredictor = false,
  onChange,
  savedPresets,
  onSavePreset,
  onDeletePreset,
  onTestSound,
  onTestSpacebar,
  onOpenVisualGuide,
}: ModulatorRackProps) {
  const isSimple = complexity === 'simple';
  const hasStudioControls = complexity === 'pro' || complexity === 'advanced';
  const [showFineTune, setShowFineTune] = useState(hasStudioControls);
  const dsp = complexity === 'advanced' ? getActiveDspChainReadout(mods) : null;
  const isSidebar = variant === 'sidebar';

  useEffect(() => {
    setShowFineTune(complexity === 'pro' || complexity === 'advanced');
  }, [complexity]);

  const activeSummary = mods.bypassed
    ? 'Stock Sound (Mods bypassed)'
    : hasStudioControls
      ? `PE ${mods.peFoam}% · Lube ${mods.lube205g0}% · ${mods.mountStyle.toUpperCase()} · ${mods.plateMaterial.toUpperCase()}`
      : `PE ${mods.peFoam}% · Lube ${mods.lube205g0}% · Tape ${mods.tapeMod}% · ${mods.plateMaterial.toUpperCase()}`;

  const actionControls = (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={() => onChange({ ...mods, bypassed: !mods.bypassed })}
        className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
          mods.bypassed ? 'border-line-strong bg-transparent text-ink-3 hover:text-ink' : 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
        }`}
      >
        {mods.bypassed ? 'Stock Sound' : 'Mods Active'}
      </button>
      <button
        type="button"
        title="Reset to Stock"
        aria-label="Reset mods to stock"
        onClick={() => onChange({ ...DEFAULT_MOD_RACK })}
        className="p-2 sm:p-1.5 rounded-lg border border-line text-muted hover:text-ink hover:border-line-strong transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <aside
      className={
        isSidebar
          ? 'bg-surface border border-line rounded-xl flex flex-col lg:h-full lg:max-h-full overflow-hidden studio-card min-w-0'
          : 'flex flex-col gap-4 min-w-0 max-w-full overflow-x-hidden'
      }
    >
      {isSidebar ? (
        <div className="px-4 pt-3.5 pb-3 border-b border-line flex items-center justify-between gap-2 shrink-0 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Sliders className="w-4 h-4 text-amber-accent shrink-0" />
            <h2 className="text-sm font-semibold text-ink truncate">Sound Modulator</h2>
          </div>
          {actionControls}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line min-w-0">
          <span className="text-xs text-muted min-w-0 flex-1 break-words leading-snug">{activeSummary}</span>
          {actionControls}
        </div>
      )}

      <div className={isSidebar ? 'flex-1 min-h-0 overflow-y-auto overflow-x-hidden studio-scroll p-4 space-y-4 min-w-0' : 'space-y-4 min-w-0'}>
        <div className="px-2.5 py-2 rounded-lg bg-canvas border border-line-soft flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-subtle leading-snug">
          <ProvenanceBadge
            kind="modeled"
            label="Simulated · RBJ DSP"
            title="Lube, PE foam, tape, plate, keycap, mount, film, case foam, stabilizer, force-break, and spring-swap controls are real-time DSP simulations — not per-unit lab recordings."
            showIcon={false}
          />
          <span>All mods &amp; spring swaps are simulated in real time — not lab recordings of modded hardware.</span>
        </div>
        {showCostPredictor && <BuildCostStrip sw={activeSwitch} mods={mods} variant="rack" />}
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <span className="text-xs font-medium text-muted">Quick Mod Presets</span>
            {!isSimple && onOpenVisualGuide && (
              <button type="button" onClick={() => onOpenVisualGuide('pe-foam')} className="text-[11px] text-amber-accent hover:opacity-80 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0">
                <HelpCircle className="w-3 h-3 shrink-0" />
                Visual Mod Guide
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-1.5 min-w-0">
            {BUILT_IN_MOD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onChange({ ...preset.mods });
                  onTestSound();
                }}
                className="min-w-0 w-full px-2.5 py-2 text-left text-xs rounded-lg border border-line bg-canvas hover:border-amber-mid hover:text-ink text-ink-3 transition-colors leading-snug break-words"
                title={preset.description}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {!isSimple && (
          <>
            <button
              type="button"
              onClick={() => setShowFineTune((prev) => !prev)}
              className="w-full min-w-0 px-3 py-2.5 sm:py-2 rounded-lg bg-canvas border border-line hover:border-line-strong flex items-center justify-between gap-2 text-xs transition-colors"
            >
              <div className="text-left min-w-0 flex-1">
                <div className="font-medium text-ink break-words">
                  {hasStudioControls
                    ? (showFineTune ? 'Hide Studio Mod Rack' : 'Studio Mod Rack & Hardware')
                    : (showFineTune ? 'Hide Core Sound Mods' : 'Fine-Tune Core Sound Mods')}
                </div>
                {!showFineTune && <div className="text-[11px] text-muted truncate mt-0.5">{activeSummary}</div>}
              </div>
              {showFineTune ? <ChevronUp className="w-4 h-4 text-muted shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted shrink-0" />}
            </button>

            {showFineTune && (
              <div className="space-y-4 pt-1 min-w-0">
                {dsp && (
                  <div className="p-2.5 rounded-lg bg-canvas border border-amber-mid/35 font-mono text-[11px] tabular-nums space-y-1 min-w-0 overflow-hidden">
                    <div className="text-amber-accent font-semibold">Live DSP Chain Readout</div>
                    <div className="text-ink-3 break-words">LPF {dsp.lubeLpfHz}Hz · Tape +{dsp.tapePeakDb}dB · PE +{dsp.peFoamPeakDb}dB</div>
                    <div className="text-muted break-words">Plate {dsp.plateHz}Hz (+{dsp.plateDb}dB) · Wet IR {dsp.wetMixPct}%</div>
                  </div>
                )}
                <ModulatorDspControls mods={mods} onChange={onChange} onOpenVisualGuide={onOpenVisualGuide} />
                {hasStudioControls && (
                  <>
                    <ModulatorProControls mods={mods} onChange={onChange} onTestSpacebar={onTestSpacebar} />
                    <ModulatorStudioExtras mods={mods} onChange={onChange} />
                    {complexity === 'advanced' && <ModulatorOverkillLab mods={mods} defaultExpanded={isSidebar} onChange={onChange} />}
                    <ModulatorPresetSaver
                      savedPresets={savedPresets}
                      onSavePreset={onSavePreset}
                      onDeletePreset={onDeletePreset}
                      onLoadPreset={(loaded) => {
                        onChange(loaded);
                        onTestSound();
                      }}
                    />
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {isSidebar && (
        <div className="shrink-0 px-4 py-2.5 border-t border-line bg-canvas/90 flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onTestSound}
            className="flex-1 min-w-0 py-2 px-3 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            Test Key
          </button>
          {onTestSpacebar && (
            <button
              type="button"
              onClick={onTestSpacebar}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              Spacebar
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
