import type { AcousticPhase, SwitchProfile } from '../types/switch';

export interface StemMechanicsState {
  stemOffsetPx: number;
  springScaleY: number;
  stemTransition: string;
  travelMm: string;
  phaseLabel: string;
  isTactileBump: boolean;
  isClickSnap: boolean;
  isBottoming: boolean;
  isTopping: boolean;
}

export function getStemMechanicsState(sw: SwitchProfile, phase: AcousticPhase, isPressed: boolean): StemMechanicsState {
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

  const isTactileBump = phase === 'actuation' && isTactile;
  const isClickSnap = phase === 'actuation' && isClicky;
  const isBottoming = phase === 'bottom-out';
  const isTopping = phase === 'top-out';

  const stemTransition = !hasBump
    ? 'transform 68ms cubic-bezier(0.22, 1, 0.36, 1)'
    : isClickSnap
      ? 'transform 56ms cubic-bezier(0.35, 0, 0.5, 1)'
      : isClicky && isBottoming
        ? 'transform 28ms cubic-bezier(0.12, 1, 0.25, 1)'
        : 'transform 44ms cubic-bezier(0.16, 1, 0.3, 1)';

  const travelMm =
    phase === 'pre-travel' ? (sw.preTravel * 0.45).toFixed(1)
      : phase === 'actuation' ? sw.preTravel.toFixed(1)
        : phase === 'bottom-out' ? sw.totalTravel.toFixed(1)
          : phase === 'top-out' ? '0.2'
            : '0.0';

  const phaseLabel =
    phase === 'pre-travel' ? 'Stem Pre-Travel'
      : phase === 'actuation'
        ? (isClicky ? 'Click-Bar Snap' : isTactile ? 'Tactile Leaf Bump' : 'Actuation Point')
        : phase === 'bottom-out' ? (isPressed ? 'Holding Bottom-Out' : 'Bottom-Out Impact')
          : phase === 'top-out' ? 'Top-Out Return'
            : 'Ready — Tap or hold keycap';

  return {
    stemOffsetPx,
    springScaleY: 1 - stemOffsetPx / 72,
    stemTransition,
    travelMm,
    phaseLabel,
    isTactileBump,
    isClickSnap,
    isBottoming,
    isTopping,
  };
}
