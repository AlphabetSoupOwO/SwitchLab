import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getStrokeDepth, getStrokeKinematics } from './demoPhysics';

function prefersReducedMotion(): boolean {
  try {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Single-clock animation & state-cycling controller for visual demos.
 * State switches (`autoIndex`) are mathematically locked to exact keystroke cycle boundaries
 * (phase === 0) so transitions never fire awkwardly mid-press.
 */
export function useDemoAutoPlay(stateCount: number, switchEveryMs = 1900, strokeCycleMs = 950) {
  const safeCount = Math.max(1, stateCount);
  const safeStrokeMs = Math.max(400, strokeCycleMs);
  const strokesPerState = Math.max(1, Math.round(switchEveryMs / safeStrokeMs));

  const [autoState, setAutoState] = useState(() => !prefersReducedMotion());
  const [clockMs, setClockMs] = useState(() => safeStrokeMs * 0.21);
  const [pausedIndex, setPausedIndex] = useState(0);
  const autoStateRef = useRef(autoState);
  autoStateRef.current = autoState;

  useEffect(() => {
    if (prefersReducedMotion() || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      return;
    }
    let rafId = 0;
    let lastTick = performance.now();
    let lastEmit = 0;
    let elapsed = clockMs;

    const tick = (now: number) => {
      const dt = Math.min(80, now - lastTick);
      lastTick = now;
      if (!document.hidden && now - lastEmit >= 16) {
        elapsed += dt;
        lastEmit = now;
        setClockMs(elapsed);
      } else if (document.hidden) {
        lastTick = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // Only restart RAF loop when stroke duration changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeStrokeMs]);

  const totalStrokes = Math.floor(clockMs / safeStrokeMs);
  const phase = (clockMs % safeStrokeMs) / safeStrokeMs;
  const computedAutoIndex = Math.floor(totalStrokes / strokesPerState) % safeCount;

  const stopAuto = useCallback(() => {
    setPausedIndex((prev) => (autoStateRef.current ? computedAutoIndex : prev));
    setAutoState(false);
  }, [computedAutoIndex]);

  const resumeAuto = useCallback(() => setAutoState(true), []);
  const toggleAuto = useCallback(() => setAutoState((p) => !p), []);
  const kinematics = useMemo(() => getStrokeKinematics(phase), [phase]);

  return {
    autoState,
    autoIndex: autoState ? computedAutoIndex : pausedIndex % safeCount,
    phase,
    kinematics,
    stopAuto,
    resumeAuto,
    toggleAuto,
  };
}

export { getStrokeDepth };
