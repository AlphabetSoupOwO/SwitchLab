import { type CSSProperties } from 'react';
import { ArrowLeftRight, Volume2 } from 'lucide-react';
import type { KeyRole } from '../audio/acousticEngine';
import { BEATMAKER_FLAVORS, type BeatmakerPadConfig } from '../data/beatmakerKits';
import type { SwitchProfile } from '../types/switch';
import { SwitchGlyph } from './SwitchGlyph';

const PAD_TOUCH_STYLE: CSSProperties = {
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
};

interface BeatmakerPadCardProps {
  pad: BeatmakerPadConfig;
  sw: SwitchProfile;
  isFlashing: boolean;
  onTrigger: () => void;
  onChangeFlavor: (flavorId: string) => void;
  onChangeRole: (role: KeyRole) => void;
  onOpenSwap: () => void;
}

export function BeatmakerPadCard({
  pad, sw, isFlashing, onTrigger, onChangeFlavor, onChangeRole, onOpenSwap,
}: BeatmakerPadCardProps) {
  const handlePadDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (e.pointerType === 'touch') {
      try { navigator.vibrate?.(5); } catch { /* ignore unsupported */ }
    }
    onTrigger();
  };

  return (
    <div
      className={`rounded-lg border p-3 transition-transform duration-75 flex flex-col justify-between gap-2.5 select-none touch-pan-y min-w-0 ${
        isFlashing
          ? 'scale-[0.985] border-[#F59E0B] bg-surface-active shadow-md'
          : 'border-line bg-surface hover:border-line-strong'
      }`}
    >
      <div className="flex items-start justify-between gap-2 min-w-0">
        <button
          type="button"
          style={PAD_TOUCH_STYLE}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePadDown}
          className="flex items-center gap-2.5 text-left min-w-0 flex-1 rounded touch-none focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
        >
          <span
            className="w-8 h-8 rounded-md font-mono text-sm font-bold flex items-center justify-center shrink-0 text-[#0B0D10]"
            style={{ backgroundColor: pad.accentHex }}
          >
            {pad.slot}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-ink leading-snug break-words">{pad.drumRole}</div>
            <div className="text-[11px] text-muted truncate" title={sw.name}>
              {sw.name}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            style={PAD_TOUCH_STYLE}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handlePadDown}
            aria-label={`Trigger pad ${pad.slot}`}
            className="p-1.5 min-w-[38px] min-h-[38px] sm:min-w-[34px] sm:min-h-[34px] rounded border border-line bg-canvas text-amber-accent hover:border-[#F59E0B] touch-none flex items-center justify-center"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenSwap}
            title={`Swap switch on Key ${pad.slot}`}
            aria-label={`Swap switch on Key ${pad.slot}`}
            className="p-1.5 min-w-[38px] min-h-[38px] sm:min-w-[34px] sm:min-h-[34px] rounded border border-line bg-canvas text-muted hover:text-ink flex items-center justify-center"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <button
        type="button"
        style={PAD_TOUCH_STYLE}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handlePadDown}
        className="w-full min-w-0 overflow-hidden py-3 sm:py-2.5 px-3 rounded border border-line-soft bg-canvas flex items-center justify-between gap-2 hover:border-[#F59E0B]/50 active:translate-y-0.5 transition-all select-none touch-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <SwitchGlyph sw={sw} size={26} detailed />
          <span className="font-mono text-[11px] tabular-nums text-ink-3 truncate">
            {sw.type} · {sw.acousticSignature.fundamentalHz}Hz · {sw.bottomOutForce}g
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase text-amber-accent shrink-0 whitespace-nowrap">
          Key {pad.slot}
        </span>
      </button>

      <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-1.5 text-xs min-w-0">
        <select
          aria-label={`Mod flavor for Pad ${pad.slot}`}
          value={pad.flavorId}
          onChange={(e) => onChangeFlavor(e.target.value)}
          className="w-full max-w-full min-w-0 px-2 py-1.5 min-h-[38px] sm:min-h-0 text-base sm:text-[11px] rounded border border-line bg-canvas text-ink focus:outline-none focus:border-[#F59E0B] truncate"
        >
          {BEATMAKER_FLAVORS.map((fl) => (
            <option key={fl.id} value={fl.id}>
              {fl.name}
            </option>
          ))}
        </select>

        <select
          aria-label={`Key role for Pad ${pad.slot}`}
          value={pad.keyRole}
          onChange={(e) => onChangeRole(e.target.value as KeyRole)}
          className="w-full max-w-full min-w-0 px-2 py-1.5 min-h-[38px] sm:min-h-0 text-base sm:text-[11px] rounded border border-line bg-canvas text-ink focus:outline-none focus:border-[#F59E0B] truncate"
        >
          <option value="alpha">1u Alpha Key</option>
          <option value="modifier">2u Modifier</option>
          <option value="space">6.25u Spacebar</option>
        </select>
      </div>
    </div>
  );
}
