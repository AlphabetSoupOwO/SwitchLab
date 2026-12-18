import { Sliders, Volume2 } from 'lucide-react';
import type { ModRackState, SavedModPreset, SwitchProfile } from '../types/switch';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { GlideSheet } from './GlideSheet';
import { ModulatorRack } from './ModulatorRack';

interface MobileModSheetProps {
  open: boolean;
  activeSwitchName: string;
  activeSwitch?: SwitchProfile;
  mods: ModRackState;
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
  return (
    <GlideSheet
      open={open}
      onClose={onClose}
      ariaLabel="Sound Modulator"
      maxWidthClass="md:max-w-lg"
      headerContent={
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-lg bg-canvas border border-line shrink-0">
            <Sliders className="w-4 h-4 text-amber-accent" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-ink">Sound Modulator</h2>
            <p className="text-xs text-muted leading-snug truncate">{activeSwitchName}</p>
          </div>
        </div>
      }
      footerContent={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTestSound}
            className="flex-1 min-h-[42px] px-3 py-2 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            Test Key
          </button>
          <button
            type="button"
            onClick={onTestSpacebar}
            className="min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink-2 hover:text-ink"
          >
            Spacebar
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink"
          >
            Done
          </button>
        </div>
      }
    >
      <ModulatorRack
        variant="sheet"
        activeSwitch={activeSwitch}
        mods={mods}
        complexity="advanced"
        showCostPredictor={showCostPredictor}
        onChange={onChange}
        savedPresets={savedPresets}
        onSavePreset={onSavePreset}
        onDeletePreset={onDeletePreset}
        onTestSound={onTestSound}
        onTestSpacebar={onTestSpacebar}
        onOpenVisualGuide={onOpenVisualGuide}
      />
    </GlideSheet>
  );
}
