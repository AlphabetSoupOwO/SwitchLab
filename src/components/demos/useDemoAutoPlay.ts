import { useCallback, useEffect, useState } from 'react';

function prefersReducedMotion(): boolean {
  try {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Automatically cycles demo comparison states before the user clicks a manual toggle.
 * Also provides a continuous 0..1 stroke cycle for lively SVG physics animations.
 */
export function useDemoAutoPlay(stateCount: number, switchEveryMs = 2600, strokeCycleMs = 1700) {
  const safeCount = Math.max(1, stateCount);
  const [autoState, setAutoState] = useState(() => !prefersReducedMotion());
  const [autoIndex, setAutoIndex] = useState(0);
  const [phase, setPhase] = useState(0.35);

  useEffect(() => {
    if (!autoState || safeCount <= 1) return;
    const id = window.setInterval(() => {
      setAutoIndex((prev) => (prev + 1) % safeCount);
    }, switchEveryMs);
    return () => window.clearInterval(id);
  }, [autoState, safeCount, switchEveryMs]);

  useEffect(() => {
    if (prefersReducedMotion() || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') return;
    let rafId = 0;
    const start = performance.now();
    let lastEmit = 0;
    const tick = (now: number) => {
      if (now - lastEmit >= 35) {
        lastEmit = now;
        setPhase(((now - start) % strokeCycleMs) / strokeCycleMs);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [strokeCycleMs]);

  const stopAuto = useCallback(() => setAutoState(false), []);
  const resumeAuto = useCallback(() => setAutoState(true), []);

  return {
    autoState,
    autoIndex: autoIndex % safeCount,
    phase,
    stopAuto,
    resumeAuto,
    toggleAuto: useCallback(() => setAutoState((p) => !p), []),
  };
}

/** Converts linear 0..1 cycle into a natural keystroke press-and-return depth (0..1). */
export function getStrokeDepth(phase: number): number {
  if (phase < 0.22) return phase / 0.22; // downstroke
  if (phase < 0.42) return 1; // bottom-out dwell
  if (phase < 0.68) return 1 - (phase - 0.42) / 0.26; // spring return
  return 0; // rest at top
}
