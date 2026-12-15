import { useEffect } from 'react';
import { Sliders, Volume2, X } from 'lucide-react';
import type { ComplexityLevel, ModRackState, SavedModPreset, SwitchProfile } from '../types/switch';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { ModulatorRack } from './ModulatorRack';

interface MobileModSheetProps {
  open: boolean;
  activeSwitchName: string;
  activeSwitch?: SwitchProfile;
  mods: ModRackState;
  complexity: ComplexityLevel;
  showCostPredictor?: boolean;
  savedPresets: SavedModPreset[];
  onClose: () => void;
  onChange: (next: ModRackState) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onTestSound: () => void;
  onTestSpacebar: () => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}

export function MobileModSheet({
  open,
  activeSwitchName,
  activeSwitch,
  mods,
  complexity,
  showCostPredictor = false,
  savedPresets,
  onClose,
  onChange,
  onSavePreset,
  onDeletePreset,
  onTestSound,
  onTestSpacebar,
  onOpenVisualGuide,
}: MobileModSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="lg:hidden fixed inset-0 z-50 bg-black/60 dark:bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sound Modulator"
    >
      <div className="w-full max-w-2xl max-h-[88dvh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="sm:hidden w-10 h-1 rounded-full bg-subtle/40 mx-auto mt-2.5 shrink-0" aria-hidden="true" />

        <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sliders className="w-4 h-4 text-amber-accent shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-ink">Sound Modulator</h2>
              <p className="text-[11px] text-muted leading-snug line-clamp-2">{activeSwitchName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modulator"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-muted hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4">
          <ModulatorRack
            variant="sheet"
            activeSwitch={activeSwitch}
            mods={mods}
            complexity={complexity}
            showCostPredictor={showCostPredictor}
            onChange={onChange}
            savedPresets={savedPresets}
            onSavePreset={onSavePreset}
            onDeletePreset={onDeletePreset}
            onTestSound={onTestSound}
            onTestSpacebar={onTestSpacebar}
            onOpenVisualGuide={onOpenVisualGuide}
          />
        </div>

        <div className="px-4 py-3 border-t border-line bg-canvas flex items-center gap-2 shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onTestSound}
            className="flex-1 min-h-[44px] px-3 py-2 text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#9A4108] dark:hover:bg-[#FBBF24] flex items-center justify-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            Test Key
          </button>
          <button
            type="button"
            onClick={onTestSpacebar}
            className="min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-md border border-line-strong bg-surface text-ink-2 hover:border-[#06B6D4]"
          >
            Spacebar
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-md border border-line-strong bg-surface text-muted hover:text-ink"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
