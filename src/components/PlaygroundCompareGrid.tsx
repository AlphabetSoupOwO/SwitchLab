import { ArrowLeftRight, AudioLines, Play, Plus, X } from 'lucide-react';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { SwitchGlyph } from './SwitchGlyph';

interface PlaygroundCompareGridProps {
  compareSwitches: SwitchProfile[];
  activeSwitchId: string;
  playingSlotId: string | null;
  mods: ModRackState;
  onSelectSwitch: (id: string) => void;
  onSwapSlot: (replaceId: string) => void;
  onRemoveSlot: (removeId: string) => void;
  onOpenAdd: () => void;
  onAudition?: (sw: SwitchProfile) => void;
  onTypingBurst?: (sw: SwitchProfile) => void;
}

export function PlaygroundCompareGrid({
  compareSwitches,
  activeSwitchId,
  playingSlotId,
  mods,
  onSelectSwitch,
  onSwapSlot,
  onRemoveSlot,
  onOpenAdd,
  onAudition,
  onTypingBurst,
}: PlaygroundCompareGridProps) {
  return (
    <div className="grid grid-cols-1 @lg/workspace:grid-cols-2 @4xl/workspace:grid-cols-3 gap-2.5">
      {compareSwitches.map((sw, idx) => {
        const isActive = sw.id === activeSwitchId;
        const isPlaying = sw.id === playingSlotId;
        const effectiveWeight = !mods.bypassed && mods.springSwapWeight ? mods.springSwapWeight : sw.bottomOutForce;

        return (
          <div
            key={sw.id}
            className={`group rounded-md border p-2.5 transition-colors flex items-center justify-between gap-2 min-w-0 ${
              isPlaying
                ? 'border-[#06B6D4] bg-[#06B6D4]/10'
                : isActive
                  ? 'border-[#F59E0B] bg-surface-active'
                  : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectSwitch(sw.id)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#F59E0B] rounded"
            >
              <div className="p-1 rounded bg-canvas border border-line shrink-0">
                <SwitchGlyph sw={sw} size={28} detailed />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-1.5 min-w-0">
                  <span className={`font-mono text-[10px] tabular-nums shrink-0 mt-0.5 ${isActive ? 'text-amber-accent font-semibold' : 'text-subtle'}`}>
                    0{idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>{sw.name}</span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-muted leading-snug mt-0.5">
                  <span className="capitalize text-amber-accent">{sw.type}</span> ·{' '}
                  <span className="capitalize text-cyan-accent">{sw.soundProfile}</span> · {effectiveWeight}gf · {sw.acousticSignature.fundamentalHz}Hz
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {onAudition && (
                <button
                  type="button"
                  onClick={() => onAudition(sw)}
                  title={`Test ${sw.name}`}
                  aria-label={`Test ${sw.name}`}
                  className="p-1.5 rounded border border-line bg-canvas text-amber-accent hover:border-[#F59E0B] transition-colors"
                >
                  <Play className="w-3 h-3" fill="currentColor" />
                </button>
              )}
              {onTypingBurst && (
                <button
                  type="button"
                  onClick={() => onTypingBurst(sw)}
                  title={`Sample burst ${sw.name}`}
                  aria-label={`Sample burst ${sw.name}`}
                  className="p-1.5 rounded border border-line bg-canvas text-cyan-accent hover:border-[#06B6D4] transition-colors"
                >
                  <AudioLines className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onSwapSlot(sw.id)}
                title={`Swap slot 0${idx + 1}`}
                aria-label={`Swap slot 0${idx + 1}`}
                className="p-1.5 rounded border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong transition-colors"
              >
                <ArrowLeftRight className="w-3 h-3" />
              </button>
              {compareSwitches.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveSlot(sw.id)}
                  title={`Remove ${sw.name}`}
                  aria-label={`Remove ${sw.name}`}
                  className="p-1.5 rounded border border-line bg-canvas text-muted hover:text-rose-500 hover:border-rose-400/50 transition-colors"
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
          className="rounded-md border border-dashed border-line-strong bg-canvas/50 hover:border-[#F59E0B]/70 hover:bg-surface p-2.5 flex items-center justify-center gap-2 text-xs font-medium text-muted hover:text-amber-accent transition-colors min-h-[54px]"
        >
          <Plus className="w-4 h-4 text-amber-accent" />
          <span>Add Switch to Compare ({compareSwitches.length}/6)</span>
        </button>
      )}
    </div>
  );
}
