import { useCallback, useEffect, useRef, useState } from 'react';
import type { AcousticPhase, SwitchProfile } from '../types/switch';
import { SwitchCrossSectionSvg } from './SwitchCrossSectionSvg';

interface SwitchStemVisualizerProps {
  sw: SwitchProfile;
  phase: AcousticPhase;
  onPressDown: () => void;
  onPressUp: () => void;
}

export function SwitchStemVisualizer({ sw, phase, onPressDown, onPressUp }: SwitchStemVisualizerProps) {
  const [isPressed, setIsPressed] = useState(false);
  const isPressedRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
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
    activePointerIdRef.current = null;
    setIsPressed(false);
    onPressUpRef.current();
  }, []);

  useEffect(() => () => {
    if (isPressedRef.current) {
      isPressedRef.current = false;
      onPressUpRef.current();
    }
  }, []);

  const isTactile = sw.type === 'tactile';
  const isClicky = sw.type === 'clicky';
  const hasBump = isTactile || isClicky;

  const stemOffsetPx =
    phase === 'pre-travel'
      ? hasBump ? (isClicky ? 9 : 10) : 17
      : phase === 'actuation'
        ? isClicky ? 15 : isTactile ? 17 : 27
        : phase === 'bottom-out'
          ? 34
          : phase === 'top-out'
            ? 2
            : 0;

  const springScaleY = 1 - stemOffsetPx / 72;
  const isTactileBump = phase === 'actuation' && isTactile;
  const isClickSnap = phase === 'actuation' && isClicky;
  const isBottoming = phase === 'bottom-out';
  const isTopping = phase === 'top-out';

  const stemTransition =
    !hasBump
      ? 'transform 68ms cubic-bezier(0.22, 1, 0.36, 1)'
      : isClickSnap
        ? 'transform 56ms cubic-bezier(0.35, 0, 0.5, 1)'
        : isClicky && isBottoming
          ? 'transform 28ms cubic-bezier(0.12, 1, 0.25, 1)'
          : 'transform 44ms cubic-bezier(0.16, 1, 0.3, 1)';

  const travelMm =
    phase === 'pre-travel'
      ? (sw.preTravel * 0.45).toFixed(1)
      : phase === 'actuation'
        ? sw.preTravel.toFixed(1)
        : phase === 'bottom-out'
          ? sw.totalTravel.toFixed(1)
          : phase === 'top-out'
            ? '0.2'
            : '0.0';

  const phaseLabel =
    phase === 'pre-travel'
      ? 'Stem Pre-Travel'
      : phase === 'actuation'
        ? isClicky
          ? 'Click-Bar Snap'
          : isTactile
            ? 'Tactile Leaf Bump'
            : 'Actuation Point'
        : phase === 'bottom-out'
          ? isPressed ? 'Holding Bottom-Out' : 'Bottom-Out Impact'
          : phase === 'top-out'
            ? 'Top-Out Return'
            : 'Ready — Press Keycap';

  return (
    <div className="flex flex-col items-center justify-between h-full bg-surface border border-line rounded-lg p-3.5 sm:p-4 select-none studio-card">
      <div className="w-full flex items-center justify-between gap-2 pb-2 border-b border-line">
        <span className="text-xs font-medium text-muted">Cross-Section Mechanics</span>
        <span className="font-mono text-xs tabular-nums text-amber-accent">{travelMm} / {sw.totalTravel.toFixed(1)} mm</span>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-pressed={isPressed}
        aria-label={`Press ${sw.name} switch cross-section`}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          activePointerIdRef.current = e.pointerId;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore unsupported */ }
          beginPress();
        }}
        onPointerUp={(e) => {
          if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return;
          try {
            if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          } catch { /* ignore unsupported */ }
          endPress();
        }}
        onPointerCancel={() => endPress()}
        onLostPointerCapture={() => endPress()}
        onBlur={() => endPress()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) beginPress();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            endPress();
          }
        }}
        className={`relative my-2 sm:my-3 w-full max-w-[175px] sm:max-w-[220px] aspect-square flex items-center justify-center rounded-md studio-grid-bg border border-line-soft focus-visible:outline-2 focus-visible:outline-[#B45309] dark:focus-visible:outline-[#F59E0B] touch-none cursor-pointer transition-transform ${isPressed ? 'scale-[0.99]' : ''}`}
      >
        <SwitchCrossSectionSvg
          sw={sw}
          stemOffsetPx={stemOffsetPx}
          springScaleY={springScaleY}
          stemTransition={stemTransition}
          isTactileBump={isTactileBump}
          isClickSnap={isClickSnap}
          isBottoming={isBottoming}
          isTopping={isTopping}
        />
      </div>

      <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-line text-xs">
        <span className="text-muted leading-snug">{phaseLabel}</span>
        <span className={`font-mono font-medium shrink-0 ${isBottoming ? 'text-amber-accent' : isTactileBump || isClickSnap || isTopping ? 'text-cyan-accent' : 'text-subtle'}`}>
          {phase === 'idle' ? 'IDLE' : phase.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
