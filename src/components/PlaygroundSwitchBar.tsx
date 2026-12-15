import { useEffect, useRef, useState } from 'react';
import { ListMusic, Plus, RefreshCw, Square } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import type { ComplexityLevel, ModRackState, SwitchProfile } from '../types/switch';
import { SwitchPickerModal } from './picker/SwitchPickerModal';
import { PlaygroundCompareGrid } from './PlaygroundCompareGrid';
import { PlaygroundModTaster, WildModFlavorButton } from './PlaygroundModTaster';
import { RandomMixControl } from './RandomMixControl';

interface PlaygroundSwitchBarProps {
  switches: SwitchProfile[];
  compareSwitches: SwitchProfile[];
  activeSwitch: SwitchProfile;
  mods: ModRackState;
  complexity: ComplexityLevel;
  showCostPredictor?: boolean;
  autoCycle: boolean;
  onToggleAutoCycle: () => void;
  onSelectSwitch: (id: string) => void;
  onAddCompareSwitch: (id: string) => void;
  onSwapCompareSwitch: (replaceId: string, nextId: string) => void;
  onRemoveCompareSwitch: (removeId: string) => void;
  onRandomMix: (count: number) => void;
  onApplyMods?: (next: ModRackState) => void;
  onToggleBypass: () => void;
  onAudition?: (sw: SwitchProfile) => void;
  onTypingBurst?: (sw: SwitchProfile) => void;
}

type PickerTarget = { mode: 'add' } | { mode: 'swap'; replaceId: string } | null;

export function PlaygroundSwitchBar({
  switches, compareSwitches, activeSwitch, mods, complexity, showCostPredictor = false, autoCycle, onToggleAutoCycle,
  onSelectSwitch, onAddCompareSwitch, onSwapCompareSwitch, onRemoveCompareSwitch,
  onRandomMix, onApplyMods, onToggleBypass, onAudition, onTypingBurst,
}: PlaygroundSwitchBarProps) {
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [playingSlotId, setPlayingSlotId] = useState<string | null>(null);
  const seqTimersRef = useRef<number[]>([]);

  const stopCompareSequence = () => {
    seqTimersRef.current.forEach((id) => window.clearTimeout(id));
    seqTimersRef.current = [];
    setPlayingSlotId(null);
  };

  useEffect(() => () => stopCompareSequence(), []);

  const playAllSlots = () => {
    if (playingSlotId) return stopCompareSequence();
    stopCompareSequence();
    compareSwitches.forEach((sw, idx) => {
      const t = window.setTimeout(() => {
        setPlayingSlotId(sw.id);
        onSelectSwitch(sw.id);
        acousticEngine.playAuditionCycle(sw, mods, sw.providers[0]);
        if (idx === compareSwitches.length - 1) {
          seqTimersRef.current.push(window.setTimeout(() => setPlayingSlotId(null), 420));
        }
      }, idx * 480);
      seqTimersRef.current.push(t);
    });
  };

  const pickerSelectedId = pickerTarget?.mode === 'swap' ? pickerTarget.replaceId : activeSwitch.id;
  const isSingleSwitch = compareSwitches.length === 1;

  return (
    <>
      <div className="p-3 rounded-md bg-canvas border border-line space-y-3 min-w-0">
        <div className="flex flex-col @2xl/workspace:flex-row @2xl/workspace:items-center justify-between gap-2.5 min-w-0">
          <div className="text-xs font-semibold text-ink flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span>Switch Comparison Bank ({compareSwitches.length}/6)</span>
            <span className="font-mono text-[11px] font-normal text-muted hidden md:inline">
              Click any slot or press Alt+1–{compareSwitches.length} while typing
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full @2xl/workspace:w-auto min-w-0 max-w-full">
            <button type="button" onClick={playAllSlots} className={`flex-1 sm:flex-none px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${playingSlotId ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint' : 'border-line-strong bg-surface text-ink hover:border-[#06B6D4]'}`}>
              {playingSlotId ? <Square className="w-3 h-3 shrink-0" fill="currentColor" /> : <ListMusic className="w-3.5 h-3.5 text-cyan-accent shrink-0" />}
              {playingSlotId ? 'Stop Tour' : `Hear All (${compareSwitches.length})`}
            </button>
            <button type="button" onClick={onToggleAutoCycle} title="Automatically cycle through your loaded switches at each sentence during Auto-Type" className={`flex-1 sm:flex-none px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${autoCycle ? 'border-[#06B6D4]/70 bg-[#06B6D4]/15 text-cyan-tint' : 'border-line-strong bg-surface text-ink-3 hover:border-line-strong hover:text-ink'}`}>
              <RefreshCw className="w-3 h-3 shrink-0" />
              Auto-Cycle
            </button>
            <button type="button" onClick={onToggleBypass} className={`flex-1 sm:flex-none px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded border flex items-center justify-center transition-colors whitespace-nowrap ${mods.bypassed ? 'border-line-strong bg-surface text-ink-3 hover:border-line-strong hover:text-ink' : 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-amber-tint'}`}>
              {mods.bypassed ? 'Stock Sound' : 'Mods Active'}
            </button>
            <RandomMixControl onRandomize={onRandomMix} label="Random Mix" />
            {complexity === 'simple' && isSingleSwitch && onApplyMods && (
              <WildModFlavorButton activeSwitch={activeSwitch} onApplyMods={onApplyMods} className="flex-1 sm:flex-none px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded border border-[#06B6D4]/55 bg-[#06B6D4]/12 text-cyan-tint hover:bg-[#06B6D4]/22 flex items-center justify-center gap-1.5 whitespace-nowrap" />
            )}
            {compareSwitches.length < 6 && (
              <button type="button" onClick={() => setPickerTarget({ mode: 'add' })} className="flex-1 sm:flex-none px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded border border-[#F59E0B]/60 bg-[#F59E0B]/12 text-amber-tint hover:bg-[#F59E0B]/20 flex items-center justify-center gap-1 whitespace-nowrap">
                <Plus className="w-3.5 h-3.5 shrink-0" />
                Add Switch
              </button>
            )}
          </div>
        </div>

        <PlaygroundCompareGrid
          compareSwitches={compareSwitches} activeSwitchId={activeSwitch.id} playingSlotId={playingSlotId} mods={mods}
          showCostPredictor={showCostPredictor}
          onSelectSwitch={onSelectSwitch} onSwapSlot={(replaceId) => setPickerTarget({ mode: 'swap', replaceId })}
          onRemoveSlot={onRemoveCompareSwitch} onOpenAdd={() => setPickerTarget({ mode: 'add' })}
          onAudition={onAudition} onTypingBurst={onTypingBurst}
        />

        {complexity !== 'simple' && isSingleSwitch && onApplyMods && (
          <PlaygroundModTaster activeSwitch={activeSwitch} mods={mods} onApplyMods={onApplyMods} />
        )}
      </div>

      <SwitchPickerModal
        open={Boolean(pickerTarget)}
        title={pickerTarget?.mode === 'swap' ? 'Swap Comparison Slot' : `Add Switch to Playground (${compareSwitches.length}/6)`}
        subtitle="Compare up to 6 switches side-by-side while typing or running Auto-Type."
        switches={switches} selectedSwitchId={pickerSelectedId} mods={mods}
        showCostPredictor={showCostPredictor}
        onSelect={(nextId) => {
          if (pickerTarget?.mode === 'swap') onSwapCompareSwitch(pickerTarget.replaceId, nextId);
          else onAddCompareSwitch(nextId);
        }}
        onClose={() => setPickerTarget(null)}
      />
    </>
  );
}
