import { useRef, type CSSProperties } from 'react';
import type { KeyRole } from '../audio/acousticEngine';
import { KEY_ROWS } from '../data/typingDeck';

interface TypingKeyDeckProps {
  activeSwitchName: string;
  pressedCodes: Set<string>;
  onKeyDownKeycap: (code: string, role: KeyRole) => void;
  onKeyUpKeycap: (code: string, role: KeyRole) => void;
  onLeaveKeycap: (code: string) => void;
}

const KEYCAP_TOUCH_STYLE: CSSProperties = {
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
};

export function TypingKeyDeck({
  activeSwitchName,
  pressedCodes,
  onKeyDownKeycap,
  onKeyUpKeycap,
  onLeaveKeycap,
}: TypingKeyDeckProps) {
  const activePointersRef = useRef<Map<number, { code: string; role: KeyRole }>>(new Map());

  const releasePointer = (pointerId: number, fallbackCode: string, fallbackRole: KeyRole, useLeave = false) => {
    const entry = activePointersRef.current.get(pointerId);
    if (!entry) return;
    activePointersRef.current.delete(pointerId);
    if (useLeave) onLeaveKeycap(entry.code || fallbackCode);
    else onKeyUpKeycap(entry.code || fallbackCode, entry.role || fallbackRole);
  };

  return (
    <div className="p-2.5 sm:p-4 rounded-lg bg-canvas border border-line space-y-2.5 sm:space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle">
        <span>Tap keys to audition (multi-touch supported; Spacebar models 6.25u stabilizer depth)</span>
        <span className="font-mono text-muted">Active Switch: <strong className="text-ink font-semibold">{activeSwitchName}</strong></span>
      </div>
      <div className="w-full flex justify-center">
        <div className="w-full max-w-[920px] p-1.5 sm:p-3 rounded-xl bg-surface/65 border border-line-strong shadow-inner">
          <div className="flex flex-col items-stretch gap-1 sm:gap-1.5 w-full">
            {KEY_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center gap-[2px] min-[370px]:gap-[3px] sm:gap-1.5 w-full">
                {row.map((k) => {
                  const isDown = pressedCodes.has(k.code);
                  const keyFlex =
                    k.role === 'space'
                      ? 'flex-[3.4] sm:flex-[6.25]'
                      : k.code === 'ShiftLeft' || k.code === 'ShiftRight'
                        ? 'flex-[2.8] sm:flex-[2.1]'
                        : k.code === 'Enter' || k.code === 'Backspace'
                          ? 'flex-[2.2] sm:flex-[2.1]'
                          : k.role === 'modifier'
                            ? 'flex-[1.55]'
                            : 'flex-1';
                  return (
                    <button
                      key={k.code}
                      type="button"
                      style={KEYCAP_TOUCH_STYLE}
                      onContextMenu={(e) => e.preventDefault()}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'mouse' && e.button !== 0) return;
                        e.preventDefault();
                        activePointersRef.current.set(e.pointerId, { code: k.code, role: k.role });
                        try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* ignore unsupported */ }
                        if (e.pointerType === 'touch') {
                          try { navigator.vibrate?.(4); } catch { /* ignore unsupported */ }
                        }
                        onKeyDownKeycap(k.code, k.role);
                      }}
                      onPointerUp={(e) => {
                        try {
                          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                        } catch { /* ignore unsupported */ }
                        releasePointer(e.pointerId, k.code, k.role);
                      }}
                      onPointerCancel={(e) => releasePointer(e.pointerId, k.code, k.role, true)}
                      onLostPointerCapture={(e) => releasePointer(e.pointerId, k.code, k.role, true)}
                      className={`${keyFlex} min-w-0 h-12 md:h-11 xl:h-12 rounded-md border font-mono text-[10px] min-[360px]:text-[11px] sm:text-xs transition-transform select-none touch-none flex items-center justify-center px-0.5 sm:px-1.5 ${
                        isDown
                          ? 'translate-y-0.5 bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] border-[#9A4108] dark:border-[#FBBF24] font-semibold'
                          : 'bg-surface text-ink-2 border-line-strong hover:border-[#B45309]/50 dark:hover:border-[#F59E0B]/50 shadow-2xs'
                      }`}
                    >
                      <span className="whitespace-nowrap">{k.code === 'Space' ? 'Space' : k.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
