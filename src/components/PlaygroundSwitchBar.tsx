import { useEffect, useRef, useState } from 'react';
import { ListMusic, Plus, RefreshCw, Square } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import type { SurpriseModRecipe } from '../data/surpriseModPool';
import type { ComplexityLevel, ModRackState, SwitchProfile } from '../types/switch';
import { generateSurpriseModRecipe } from '../utils/surpriseRecipes';
import { SwitchPickerModal } from './picker/SwitchPickerModal';
import { PlaygroundCompareGrid, type PlaygroundSlotModEntry } from './PlaygroundCompareGrid';
import { PlaygroundModTaster, WildModFlavorButton } from './PlaygroundModTaster';
import { RandomMixControl } from './RandomMixControl';

interface PlaygroundSwitchBarProps {
  switches: SwitchProfile[];
  compareSwitches: SwitchProfile[];
  activeSwitch: SwitchProfile;
  mods: ModRackState;
  slotMods: Record<string, PlaygroundSlotModEntry>;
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
  onApplySlotMod: (switchId: string, entry: PlaygroundSlotModEntry) => void;
  onClearSlotMod: (switchId: string) => void;
  onToggleBypass: () => void;
  onAudition?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
}

type PickerTarget = { mode: 'add' } | { mode: 'swap'; replaceId: string } | null;

export function PlaygroundSwitchBar({
  switches, compareSwitches, activeSwitch, mods, slotMods, complexity, showCostPredictor = false, autoCycle, onToggleAutoCycle,
  onSelectSwitch, onAddCompareSwitch, onSwapCompareSwitch, onRemoveCompareSwitch,
  onRandomMix, onApplyMods, onApplySlotMod, onClearSlotMod, onToggleBypass, onAudition, onTypingBurst,
}: PlaygroundSwitchBarProps) {
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [playingSlotId, setPlayingSlotId] = useState<string | null>(null);
  const [simpleWildNote, setSimpleWildNote] = useState<SurpriseModRecipe | null>(null);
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
        const slotEffective = slotMods[sw.id]?.mods || mods;
        setPlayingSlotId(sw.id);
        onSelectSwitch(sw.id);
        acousticEngine.playAuditionCycle(sw, slotEffective, sw.providers[0]);
        if (idx === compareSwitches.length - 1) {
          seqTimersRef.current.push(window.setTimeout(() => setPlayingSlotId(null), 420));
        }
      }, idx * 480);
      seqTimersRef.current.push(t);
    });
  };

  const handleRollWildForSlot = (sw: SwitchProfile) => {
    const recipe = generateSurpriseModRecipe();
    const nextMods: ModRackState = { ...recipe.mods, bypassed: false };
    if (compareSwitches.length === 1 && onApplyMods) {
      onApplyMods(nextMods);
      onClearSlotMod(sw.id);
      setSimpleWildNote(recipe);
    } else {
      onApplySlotMod(sw.id, { mods: nextMods, label: recipe.name, summary: recipe.summary });
    }
    onSelectSwitch(sw.id);
    acousticEngine.playTypingBurst(sw, nextMods, sw.providers[0]);
  };

  const pickerSelectedId = pickerTarget?.mode === 'swap' ? pickerTarget.replaceId : activeSwitch.id;
  const isSingleSwitch = compareSwitches.length === 1;
  const showExtendableTaster = complexity !== 'simple' && isSingleSwitch && Boolean(onApplyMods);
  const showTopWildButton = Boolean(onApplyMods) && !showExtendableTaster;
  const activeEffectiveMods = slotMods[activeSwitch.id]?.mods || mods;

  return (
    <>
      <div className="p-3.5 rounded-md bg-canvas border border-line space-y-3 min-w-0 max-w-full">
        <div className="flex flex-col @5xl/workspace:flex-row @5xl/workspace:items-center justify-between gap-2.5 min-w-0">
          <div className="text-xs font-semibold text-ink flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span>Switch Comparison Bank ({compareSwitches.length}/6)</span>
            <span className="font-mono text-[11px] font-normal text-muted hidden md:inline">
              · Click any slot or press Alt+1–{compareSwitches.length} while typing
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full @5xl/workspace:w-auto min-w-0 max-w-full">
            <button type="button" onClick={playAllSlots} className={`flex-1 sm:flex-none px-2.5 h-9 sm:h-8 text-xs font-medium rounded border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${playingSlotId ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint' : 'border-line-strong bg-surface text-ink hover:border-[#06B6D4]'}`}>
              {playingSlotId ? <Square className="w-3 h-3 shrink-0" fill="currentColor" /> : <ListMusic className="w-3.5 h-3.5 text-cyan-accent shrink-0" />}
              {playingSlotId ? 'Stop Tour' : `Hear All (${compareSwitches.length})`}
            </button>
            <button type="button" onClick={onToggleAutoCycle} title="Automatically cycle through your loaded switches at each sentence during Auto-Type" className={`flex-1 sm:flex-none px-2.5 h-9 sm:h-8 text-xs font-medium rounded border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${autoCycle ? 'border-[#06B6D4]/70 bg-[#06B6D4]/15 text-cyan-tint' : 'border-line-strong bg-surface text-ink-3 hover:border-line-strong hover:text-ink'}`}>
              <RefreshCw className="w-3 h-3 shrink-0" />
              Auto-Cycle
            </button>
            <button type="button" onClick={onToggleBypass} className={`flex-1 sm:flex-none px-2.5 h-9 sm:h-8 text-xs font-medium rounded border flex items-center justify-center transition-colors whitespace-nowrap ${mods.bypassed ? 'border-line-strong bg-surface text-ink-3 hover:border-line-strong hover:text-ink' : 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-amber-tint'}`}>
              {mods.bypassed ? 'Stock Sound' : 'Mods Active'}
            </button>
            <RandomMixControl onRandomize={onRandomMix} label="Random Mix" />
            {showTopWildButton && onApplyMods && (
              <WildModFlavorButton
                activeSwitch={activeSwitch}
                onApplyMods={(nextMods) => {
                  if (isSingleSwitch) {
                    onApplyMods(nextMods);
                    onClearSlotMod(activeSwitch.id);
                  }
                }}
                onRolled={(recipe) => {
                  setSimpleWildNote(recipe);
                  if (!isSingleSwitch) {
                    const stamped: ModRackState = { ...recipe.mods, bypassed: false };
                    onApplySlotMod(activeSwitch.id, { mods: stamped, label: recipe.name, summary: recipe.summary });
                    acousticEngine.playTypingBurst(activeSwitch, stamped, activeSwitch.providers[0]);
                  }
                }}
                skipAudio={!isSingleSwitch}
                className="flex-1 sm:flex-none px-2.5 h-9 sm:h-8 text-xs font-semibold rounded border border-[#4F46E5]/50 bg-indigo-soft text-indigo-accent hover:opacity-85 flex items-center justify-center gap-1.5 whitespace-nowrap"
              />
            )}
            {compareSwitches.length < 6 && (
              <button type="button" onClick={() => setPickerTarget({ mode: 'add' })} className="flex-1 sm:flex-none px-2.5 h-9 sm:h-8 text-xs font-semibold rounded border border-[#F59E0B]/60 bg-[#F59E0B]/12 text-amber-tint hover:bg-[#F59E0B]/20 flex items-center justify-center gap-1 whitespace-nowrap">
                <Plus className="w-3.5 h-3.5 shrink-0" />
                Add Switch
              </button>
            )}
          </div>
        </div>

        {showTopWildButton && simpleWildNote && isSingleSwitch && !mods.bypassed && (
          <div className="px-3 py-1.5 rounded border border-[#4F46E5]/40 bg-indigo-soft text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-indigo-accent">{simpleWildNote.name}:</span>{' '}
              <span className="text-ink-2">{simpleWildNote.summary}</span>
            </div>
            <span className="font-mono text-[10px] uppercase text-indigo-accent">{simpleWildNote.tier}</span>
          </div>
        )}

        <PlaygroundCompareGrid
          compareSwitches={compareSwitches} activeSwitchId={activeSwitch.id} playingSlotId={playingSlotId} mods={mods}
          slotMods={slotMods} showCostPredictor={showCostPredictor}
          onSelectSwitch={onSelectSwitch} onSwapSlot={(replaceId) => setPickerTarget({ mode: 'swap', replaceId })}
          onRemoveSlot={onRemoveCompareSwitch} onOpenAdd={() => setPickerTarget({ mode: 'add' })}
          onAudition={onAudition} onTypingBurst={onTypingBurst}
          onRollWildForSlot={handleRollWildForSlot} onClearSlotMod={onClearSlotMod}
        />

        {showExtendableTaster && onApplyMods && (
          <PlaygroundModTaster activeSwitch={activeSwitch} mods={mods} onApplyMods={onApplyMods} />
        )}
      </div>

      <SwitchPickerModal
        open={Boolean(pickerTarget)}
        title={pickerTarget?.mode === 'swap' ? 'Swap Comparison Slot' : `Add Switch to Playground (${compareSwitches.length}/6)`}
        subtitle="Compare up to 6 switches side-by-side while typing or running Auto-Type."
        switches={switches} selectedSwitchId={pickerSelectedId} mods={activeEffectiveMods}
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
