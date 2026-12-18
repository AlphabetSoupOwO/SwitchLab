import { ArrowLeftRight, AudioLines, Dices, Play, Plus, RotateCcw, X } from 'lucide-react';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { predictBuildCost } from '../utils/costPredictor';
import { CostTierBadge } from './CostTierBadge';
import { SwitchGlyph } from './SwitchGlyph';

export interface PlaygroundSlotModEntry {
  mods: ModRackState;
  label: string;
  summary: string;
}

interface PlaygroundCompareGridProps {
  compareSwitches: SwitchProfile[];
  activeSwitchId: string;
  playingSlotId: string | null;
  mods: ModRackState;
  slotMods: Record<string, PlaygroundSlotModEntry>;
  showCostPredictor?: boolean;
  onSelectSwitch: (id: string) => void;
  onSwapSlot: (replaceId: string) => void;
  onRemoveSlot: (removeId: string) => void;
  onOpenAdd: () => void;
  onAudition?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
  onRollWildForSlot: (sw: SwitchProfile) => void;
  onClearSlotMod: (switchId: string) => void;
}

export function PlaygroundCompareGrid({
  compareSwitches,
  activeSwitchId,
  playingSlotId,
  mods,
  slotMods,
  showCostPredictor = false,
  onSelectSwitch,
  onSwapSlot,
  onRemoveSlot,
  onOpenAdd,
  onAudition,
  onTypingBurst,
  onRollWildForSlot,
  onClearSlotMod,
}: PlaygroundCompareGridProps) {
  const gridColsClass =
    compareSwitches.length === 1
      ? 'grid-cols-1 @lg/workspace:grid-cols-2'
      : 'grid-cols-1 @lg/workspace:grid-cols-2 @4xl/workspace:grid-cols-3';

  return (
    <div className={`grid ${gridColsClass} gap-3 min-w-0`}>
      {compareSwitches.map((sw, idx) => {
        const isActive = sw.id === activeSwitchId;
        const isPlaying = sw.id === playingSlotId;
        const customEntry = slotMods[sw.id];
        const effectiveMods = customEntry?.mods || mods;
        const effectiveWeight = !effectiveMods.bypassed && effectiveMods.springSwapWeight
          ? effectiveMods.springSwapWeight
          : sw.bottomOutForce;
        const costPrediction = showCostPredictor ? predictBuildCost(sw, effectiveMods) : null;

        return (
          <div
            key={sw.id}
            className={`group rounded-xl border p-2.5 transition-colors flex flex-col justify-between gap-2 min-w-0 ${
              isPlaying
                ? 'border-amber-accent bg-amber-soft/55'
                : isActive
                  ? 'border-amber-mid bg-surface-active'
                  : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectSwitch(sw.id)}
              className="flex items-start gap-2.5 min-w-0 w-full text-left focus-visible:outline-2 focus-visible:outline-amber-accent rounded-lg"
            >
              <div className="p-1 rounded-lg bg-canvas border border-line shrink-0">
                <SwitchGlyph sw={sw} size={28} detailed />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-1.5 min-w-0">
                  <span className={`font-mono text-[10px] tabular-nums shrink-0 mt-0.5 ${isActive ? 'text-amber-accent font-semibold' : 'text-subtle'}`}>
                    0{idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>{sw.name}</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-muted leading-snug mt-0.5 flex flex-wrap items-center gap-x-1">
                  <span className="capitalize text-amber-accent">{sw.type}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize text-ink-3">{sw.soundProfile}</span>
                  <span aria-hidden="true">·</span>
                  <span>{effectiveWeight}gf</span>
                  <span aria-hidden="true">·</span>
                  <span>{sw.acousticSignature.fundamentalHz}Hz</span>
                  {costPrediction && (
                    <>
                      <span aria-hidden="true">·</span>
                      <CostTierBadge cost={costPrediction.totalTier} showLabel={false} />
                    </>
                  )}
                </div>
              </div>
            </button>

            {customEntry && (
              <div className="px-2 py-1 rounded-lg border border-amber-mid/55 bg-amber-soft/60 flex items-center justify-between gap-1.5 text-[11px] min-w-0">
                <span className="text-amber-tint font-medium truncate" title={customEntry.summary}>
                  {customEntry.label}
                </span>
                <button
                  type="button"
                  onClick={() => onClearSlotMod(sw.id)}
                  title="Revert this switch to global Modulator Rack settings"
                  aria-label={`Reset wacky mod for ${sw.name}`}
                  className="text-amber-tint hover:text-ink p-0.5 shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            )}

            <div className="flex items-end justify-between gap-1.5 pt-1.5 border-t border-line-soft min-w-0">
              <div className="flex flex-wrap items-center gap-1 min-w-0 flex-1">
                {onAudition && (
                  <button
                    type="button"
                    onClick={() => onAudition(sw, effectiveMods)}
                    title={`Test ${sw.name}`}
                    aria-label={`Test ${sw.name}`}
                    className="px-2 py-1 min-h-[30px] sm:min-h-0 rounded-lg border border-amber-mid/60 bg-amber-soft/50 text-[11px] font-medium text-amber-tint hover:border-amber-accent flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3 h-3 shrink-0" fill="currentColor" />
                    <span>Key</span>
                  </button>
                )}
                {onTypingBurst && (
                  <button
                    type="button"
                    onClick={() => onTypingBurst(sw, effectiveMods)}
                    title={`Sample burst ${sw.name}`}
                    aria-label={`Sample burst ${sw.name}`}
                    className="px-2 py-1 min-h-[30px] sm:min-h-0 rounded-lg border border-line bg-canvas text-[11px] font-medium text-amber-accent hover:border-amber-mid flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <AudioLines className="w-3 h-3 shrink-0" />
                    <span>Burst</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRollWildForSlot(sw)}
                  title={`Apply random wacky mod flavor to ${sw.name}`}
                  aria-label={`Apply random wacky mod to ${sw.name}`}
                  className={`px-2 py-1 min-h-[30px] sm:min-h-0 rounded-lg border text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                    customEntry
                      ? 'border-amber-mid bg-amber-soft text-amber-tint'
                      : 'border-line bg-canvas text-ink-2 hover:border-amber-mid'
                  }`}
                >
                  <Dices className="w-3 h-3 shrink-0" />
                  <span>Wild</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwapSlot(sw.id)}
                  title={`Swap slot 0${idx + 1}`}
                  aria-label={`Swap slot 0${idx + 1}`}
                  className="px-2 py-1 min-h-[30px] sm:min-h-0 rounded-lg border border-line bg-canvas text-[11px] font-medium text-muted hover:text-ink hover:border-line-strong flex items-center gap-1 transition-colors whitespace-nowrap"
                >
                  <ArrowLeftRight className="w-3 h-3 shrink-0" />
                  <span>Swap</span>
                </button>
              </div>

              {compareSwitches.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveSlot(sw.id)}
                  title={`Remove ${sw.name}`}
                  aria-label={`Remove ${sw.name}`}
                  className="p-1.5 min-w-[30px] min-h-[30px] sm:min-w-0 sm:min-h-0 rounded-lg border border-line bg-canvas text-muted hover:text-rose-500 hover:border-rose-400/50 flex items-center justify-center transition-colors shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {compareSwitches.length < 6 && (
        <button
          type="button"
          onClick={onOpenAdd}
          className="rounded-xl border border-dashed border-line-strong bg-canvas/50 hover:border-amber-mid hover:bg-surface p-3 flex items-center justify-center gap-2 text-xs font-medium text-muted hover:text-amber-accent transition-colors min-h-[82px]"
        >
          <Plus className="w-4 h-4 text-amber-accent shrink-0" />
          <span>Add Switch to Compare ({compareSwitches.length}/6)</span>
        </button>
      )}
    </div>
  );
}
