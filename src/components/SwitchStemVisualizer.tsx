import { useRef, type CSSProperties } from 'react';
import { useTouchSwitchPress } from '../hooks/useTouchSwitchPress';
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
  touchAction: 'none',
  userSelect: 'none',
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
  WebkitTapHighlightColor: 'transparent',
};

export function SwitchStemVisualizer({ sw, phase, onPressDown, onPressUp }: SwitchStemVisualizerProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const {
    isPressed,
    handleMouseDown,
    handleKeyDown,
    handleKeyUp,
    releaseAllInputs,
  } = useTouchSwitchPress(padRef, onPressDown, onPressUp);

  const m = getStemMechanicsState(sw, phase, isPressed);

  return (
    <div className="flex flex-col items-center justify-between h-full bg-surface border border-line rounded-lg p-3.5 sm:p-4 select-none touch-pan-y studio-card">
      <div className="w-full flex items-center justify-between gap-2 pb-2 border-b border-line">
        <span className="text-xs font-medium text-muted">Cross-Section Mechanics</span>
        <span className="font-mono text-xs tabular-nums text-amber-accent">{m.travelMm} / {sw.totalTravel.toFixed(1)} mm</span>
      </div>

      <div
        ref={padRef}
        role="button"
        tabIndex={0}
        aria-pressed={isPressed}
        aria-label={`Press ${sw.name} switch cross-section`}
        style={TOUCH_PAD_STYLE}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        onMouseDown={handleMouseDown}
        onBlur={releaseAllInputs}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        className={`relative my-2 sm:my-3 w-full max-w-[244px] sm:max-w-[250px] min-h-[200px] sm:min-h-[220px] aspect-square flex items-center justify-center rounded-lg studio-grid-bg border focus-visible:outline-2 focus-visible:outline-[#B45309] dark:focus-visible:outline-[#F59E0B] touch-none select-none cursor-pointer transition-all duration-75 ${
          isPressed
            ? 'scale-[0.98] bg-amber-soft/20 border-[#B45309]/75 dark:border-[#F59E0B]/75 ring-2 ring-[#B45309]/30 dark:ring-[#F59E0B]/35'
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
