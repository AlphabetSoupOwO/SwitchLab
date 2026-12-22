import { useRef, type CSSProperties } from 'react';
import { useAcousticPhase } from '../hooks/useAcousticPhase';
import { useTouchSwitchPress } from '../hooks/useTouchSwitchPress';
import type { AcousticPhase, SwitchProfile } from '../types/switch';
import { getStemMechanicsState } from '../utils/stemMechanics';
import { SwitchCrossSectionSvg } from './SwitchCrossSectionSvg';

interface SwitchStemVisualizerProps {
  sw: SwitchProfile;
  phase?: AcousticPhase;
  compact?: boolean;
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

export function SwitchStemVisualizer({ sw, phase: propPhase, compact = false, onPressDown, onPressUp }: SwitchStemVisualizerProps) {
  const subscribedPhase = useAcousticPhase();
  const phase = propPhase ?? subscribedPhase.currentPhase;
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
    <div className={`flex flex-col items-center justify-between ${compact ? 'p-3' : 'h-full p-3.5 sm:p-4'} bg-canvas/70 border border-line rounded-xl select-none touch-pan-y min-w-0`}>
      <div className="w-full flex items-center justify-between gap-2 pb-2 border-b border-line">
        <span className="text-[11px] font-medium text-muted tracking-tight">Cross-Section Mechanics</span>
        <span className="font-mono text-[11px] font-medium tabular-nums text-amber-accent">{m.travelMm} / {sw.totalTravel.toFixed(1)} mm</span>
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
        className={`relative ${compact ? 'my-2 w-full h-[206px] sm:h-[222px]' : 'my-2.5 sm:my-3 w-full flex-1 min-h-[214px] sm:min-h-[238px]'} flex items-center justify-center rounded-xl bg-canvas studio-grid-bg border focus-visible:outline-2 focus-visible:outline-amber-accent touch-none select-none cursor-pointer overflow-hidden transition-all duration-100 ${
          isPressed
            ? 'scale-[0.985] border-amber-accent ring-2 ring-amber-mid'
            : 'border-line hover:border-line-strong'
        }`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute top-2 left-2.5 font-mono text-[9.5px] uppercase tracking-wider text-subtle">
          {sw.type}{sw.totalTravel <= 3.7 ? ' · long-pole' : ''}
        </span>
        <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2.5 font-mono text-[9.5px] tabular-nums text-subtle">
          {sw.actuationForce}gf act
        </span>

        <div className={compact ? 'w-full h-full px-2 pt-5 pb-1.5 flex items-center justify-center' : 'w-full max-w-[336px] h-[222px] sm:h-[236px] px-2 pt-4 pb-1 flex items-center justify-center'}>
          <SwitchCrossSectionSvg
            sw={sw}
            stemOffsetPx={m.stemOffsetPx}
            springScaleY={m.springScaleY}
            stemTransition={m.stemTransition}
            isTactileBump={m.isTactileBump}
            isClickSnap={m.isClickSnap}
            isBottoming={m.isBottoming}
            isTopping={m.isTopping}
            compact={compact}
          />
        </div>
      </div>

      <div className="w-full flex items-center justify-between gap-2 pt-2 mt-0.5 border-t border-line text-[11px] min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span className="font-mono text-[10.5px] tabular-nums text-subtle whitespace-nowrap shrink-0">
            {sw.preTravel.toFixed(1)}mm pre · {sw.bottomOutForce}gf bot
          </span>
          <span aria-hidden="true" className="text-subtle shrink-0">·</span>
          <span className="text-muted leading-snug truncate">{m.phaseLabel}</span>
        </div>
        <span className={`font-mono font-semibold shrink-0 tabular-nums ${m.isBottoming ? 'text-amber-accent' : m.isTactileBump || m.isClickSnap || m.isTopping ? 'text-amber-tint' : 'text-subtle'}`}>
          {phase === 'idle' ? 'IDLE' : phase.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
