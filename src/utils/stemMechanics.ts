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
      ? hasBump ? (isClicky ? 10 : 11) : 18
      : phase === 'actuation'
        ? isClicky ? 17 : isTactile ? 19 : 28
        : phase === 'bottom-out'
          ? 34
          : phase === 'top-out'
            ? (isPressed ? 12 : 2)
            : (isPressed ? 12 : 0);

  const isTactileBump = phase === 'actuation' && isTactile;
  const isClickSnap = phase === 'actuation' && isClicky;
  const isBottoming = phase === 'bottom-out';
  const isTopping = phase === 'top-out';

  const stemTransition = !hasBump
    ? 'transform 34ms cubic-bezier(0.22, 1, 0.36, 1)'
    : isClickSnap
      ? 'transform 30ms cubic-bezier(0.35, 0, 0.5, 1)'
      : isClicky && isBottoming
        ? 'transform 20ms cubic-bezier(0.12, 1, 0.25, 1)'
        : 'transform 26ms cubic-bezier(0.16, 1, 0.3, 1)';

  const travelMm =
    phase === 'pre-travel' ? (sw.preTravel * 0.45).toFixed(1)
      : phase === 'actuation' ? sw.preTravel.toFixed(1)
        : phase === 'bottom-out' ? sw.totalTravel.toFixed(1)
          : phase === 'top-out' ? '0.2'
            : isPressed ? (sw.preTravel * 0.35).toFixed(1) : '0.0';

  const phaseLabel =
    phase === 'pre-travel' ? 'Stem Pre-Travel'
      : phase === 'actuation'
        ? (isClicky ? 'Click-Bar Snap' : isTactile ? 'Tactile Leaf Bump' : 'Actuation Point')
        : phase === 'bottom-out' ? (isPressed ? 'Holding Bottom-Out' : 'Bottom-Out Impact')
          : phase === 'top-out' ? 'Top-Out Return'
            : 'Ready — Tap or hold switch';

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
