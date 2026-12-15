import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AcousticPhase, SwitchProfile } from '../types/switch';
import { getStemMechanicsState } from '../utils/stemMechanics';
import { SwitchCrossSectionSvg } from './SwitchCrossSectionSvg';

interface SwitchStemVisualizerProps {
  sw: SwitchProfile;
  phase: AcousticPhase;
  onPressDown: () => void;
  onPressUp: () => void;
}

const TOUCH_PAD_STYLE: CSSProperties = {
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
};

export function SwitchStemVisualizer({ sw, phase, onPressDown, onPressUp }: SwitchStemVisualizerProps) {
  const [isPressed, setIsPressed] = useState(false);
  const isPressedRef = useRef(false);
  const activePointersRef = useRef<Set<number>>(new Set());
  const keyboardPressedRef = useRef(false);
  const onPressUpRef = useRef(onPressUp);
  onPressUpRef.current = onPressUp;

  const beginPress = useCallback(() => {
    if (isPressedRef.current) return;
    isPressedRef.current = true;
    setIsPressed(true);
    onPressDown();
  }, [onPressDown]);

  const endPress = useCallback(() => {
    if (!isPressedRef.current) return;
    isPressedRef.current = false;
    setIsPressed(false);
    onPressUpRef.current();
  }, []);

  const releaseAllInputs = useCallback(() => {
    activePointersRef.current.clear();
    keyboardPressedRef.current = false;
    endPress();
  }, [endPress]);

  const releasePointer = useCallback((pointerId: number) => {
    if (!activePointersRef.current.delete(pointerId)) return;
    if (activePointersRef.current.size === 0 && !keyboardPressedRef.current) {
      endPress();
    }
  }, [endPress]);

  useEffect(() => () => {
    if (isPressedRef.current) {
      isPressedRef.current = false;
      activePointersRef.current.clear();
      keyboardPressedRef.current = false;
      onPressUpRef.current();
    }
  }, []);

  const m = getStemMechanicsState(sw, phase, isPressed);

  return (
    <div className="flex flex-col items-center justify-between h-full bg-surface border border-line rounded-lg p-3.5 sm:p-4 select-none touch-pan-y studio-card">
      <div className="w-full flex items-center justify-between gap-2 pb-2 border-b border-line">
        <span className="text-xs font-medium text-muted">Cross-Section Mechanics</span>
        <span className="font-mono text-xs tabular-nums text-amber-accent">{m.travelMm} / {sw.totalTravel.toFixed(1)} mm</span>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-pressed={isPressed}
        aria-label={`Press ${sw.name} switch cross-section`}
        style={TOUCH_PAD_STYLE}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault();
          activePointersRef.current.add(e.pointerId);
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore unsupported */ }
          if (e.pointerType === 'touch') {
            try { navigator.vibrate?.(6); } catch { /* ignore unsupported */ }
          }
          beginPress();
        }}
        onPointerUp={(e) => {
          try {
            if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          } catch { /* ignore unsupported */ }
          releasePointer(e.pointerId);
        }}
        onPointerCancel={(e) => releasePointer(e.pointerId)}
        onLostPointerCapture={(e) => releasePointer(e.pointerId)}
        onBlur={releaseAllInputs}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) {
              keyboardPressedRef.current = true;
              beginPress();
            }
          }
        }}
        onKeyUp={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            keyboardPressedRef.current = false;
            if (activePointersRef.current.size === 0) endPress();
          }
        }}
        className={`relative my-2 sm:my-3 w-full max-w-[232px] sm:max-w-[240px] min-h-[192px] sm:min-h-[220px] aspect-square flex items-center justify-center rounded-lg studio-grid-bg border focus-visible:outline-2 focus-visible:outline-[#B45309] dark:focus-visible:outline-[#F59E0B] touch-none select-none cursor-pointer transition-all duration-75 ${
          isPressed
            ? 'scale-[0.97] border-[#B45309]/70 dark:border-[#F59E0B]/70 ring-2 ring-[#B45309]/35 dark:ring-[#F59E0B]/40'
            : 'border-line-soft hover:border-line-strong'
        }`}
      >
        <SwitchCrossSectionSvg
          sw={sw}
          stemOffsetPx={m.stemOffsetPx}
          springScaleY={m.springScaleY}
          stemTransition={m.stemTransition}
          isTactileBump={m.isTactileBump}
          isClickSnap={m.isClickSnap}
          isBottoming={m.isBottoming}
          isTopping={m.isTopping}
        />
      </div>

      <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-line text-xs">
        <span className="text-muted leading-snug">{m.phaseLabel}</span>
        <span className={`font-mono font-medium shrink-0 ${m.isBottoming ? 'text-amber-accent' : m.isTactileBump || m.isClickSnap || m.isTopping ? 'text-cyan-accent' : 'text-subtle'}`}>
          {phase === 'idle' ? 'IDLE' : phase.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
