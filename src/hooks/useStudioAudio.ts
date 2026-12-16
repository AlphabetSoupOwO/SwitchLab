import { useCallback, useEffect, useRef, useState } from 'react';
import { acousticEngine, type KeyRole } from '../audio/acousticEngine';
import type { AcousticPhase, ModRackState, PhaseEvent, SwitchProfile, SwitchType } from '../types/switch';

function getPhaseDwellMs(phase: AcousticPhase, switchType?: SwitchType): number {
  if (phase === 'idle') return 24;
  if (phase === 'pre-travel') return 10;
  if (phase === 'actuation') {
    if (switchType === 'clicky') return 28;
    if (switchType === 'tactile') return 20;
    return 10;
  }
  if (phase === 'bottom-out') return 24;
  return 34;
}

export function useStudioAudio(
  activeSwitch: SwitchProfile,
  activeProviderId: string,
  mods: ModRackState,
  activeTab: string,
  onSelectSwitch: (id: string) => void,
  onSelectProvider: (id: string) => void
) {
  const [currentPhase, setCurrentPhase] = useState<AcousticPhase>('idle');
  const [recentEvents, setRecentEvents] = useState<PhaseEvent[]>([]);
  const queueTimersRef = useRef<number[]>([]);
  const idleTimerRef = useRef<number | null>(null);
  const nextSlotTimeRef = useRef<number>(0);
  const manualHoldCountRef = useRef<number>(0);
  const lastStemDownAtRef = useRef<number>(0);
  const pendingUpstrokeRef = useRef<number | null>(null);

  const clearVisualTimers = useCallback(() => {
    queueTimersRef.current.forEach((id) => window.clearTimeout(id));
    queueTimersRef.current = [];
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (pendingUpstrokeRef.current) {
      window.clearTimeout(pendingUpstrokeRef.current);
      pendingUpstrokeRef.current = null;
    }
  }, []);

  useEffect(() => {
    const applyVisualPhase = (evt: PhaseEvent) => {
      setCurrentPhase(evt.phase);
      if (evt.phase !== 'idle') setRecentEvents((prev) => [evt, ...prev].slice(0, 12));
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      if (evt.phase === 'top-out') {
        if (manualHoldCountRef.current === 0) {
          idleTimerRef.current = window.setTimeout(() => setCurrentPhase('idle'), 95);
        }
      } else if (evt.phase !== 'idle' && manualHoldCountRef.current === 0) {
        idleTimerRef.current = window.setTimeout(() => setCurrentPhase('idle'), 650);
      }
    };

    const unsub = acousticEngine.subscribePhases((evt) => {
      const now = performance.now();
      const dwell = getPhaseDwellMs(evt.phase, evt.switchType ?? activeSwitch.type);
      if (evt.phase === 'pre-travel') {
        clearVisualTimers();
        nextSlotTimeRef.current = now + dwell;
        applyVisualPhase(evt);
        return;
      }
      const scheduledAt = Math.max(now, nextSlotTimeRef.current);
      const delay = Math.round(scheduledAt - now);
      nextSlotTimeRef.current = scheduledAt + dwell;
      if (delay <= 8) {
        applyVisualPhase(evt);
      } else {
        const timerId = window.setTimeout(() => {
          queueTimersRef.current = queueTimersRef.current.filter((t) => t !== timerId);
          applyVisualPhase(evt);
        }, delay);
        queueTimersRef.current.push(timerId);
      }
    });

    const handleWindowBlur = () => {
      if (manualHoldCountRef.current > 0) {
        manualHoldCountRef.current = 0;
        clearVisualTimers();
        setCurrentPhase('idle');
      }
    };
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      unsub();
      window.removeEventListener('blur', handleWindowBlur);
      clearVisualTimers();
    };
  }, [clearVisualTimers, activeSwitch.type]);

  useEffect(() => {
    manualHoldCountRef.current = 0;
    acousticEngine.stopActiveSequences();
    clearVisualTimers();
    setCurrentPhase('idle');
  }, [activeTab, clearVisualTimers]);

  const getProviderFor = useCallback(
    (sw: SwitchProfile, providerId?: string) => sw.providers.find((p) => p.providerId === (providerId || activeProviderId)) || sw.providers[0],
    [activeProviderId]
  );

  const handleAudition = useCallback(
    (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => {
      manualHoldCountRef.current = 0;
      onSelectSwitch(sw.id);
      if (providerId) onSelectProvider(providerId);
      acousticEngine.playAuditionCycle(sw, modsOverride || mods, getProviderFor(sw, providerId));
    },
    [mods, getProviderFor, onSelectSwitch, onSelectProvider]
  );

  const handleTypingBurst = useCallback(
    (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => {
      manualHoldCountRef.current = 0;
      onSelectSwitch(sw.id);
      if (providerId) onSelectProvider(providerId);
      acousticEngine.playTypingBurst(sw, modsOverride || mods, getProviderFor(sw, providerId));
    },
    [mods, getProviderFor, onSelectSwitch, onSelectProvider]
  );

  const handleStemDown = useCallback(
    (swOverride?: SwitchProfile, role: KeyRole = 'alpha', modsOverride?: ModRackState) => {
      if (pendingUpstrokeRef.current) {
        window.clearTimeout(pendingUpstrokeRef.current);
        pendingUpstrokeRef.current = null;
      }
      lastStemDownAtRef.current = performance.now();
      manualHoldCountRef.current += 1;
      if (manualHoldCountRef.current === 1) {
        acousticEngine.stopActiveSequences();
      }
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      const target = swOverride || activeSwitch;
      acousticEngine.triggerDownstroke(target, modsOverride || mods, getProviderFor(target), role);
    },
    [activeSwitch, mods, getProviderFor]
  );

  const handleStemUp = useCallback(
    (swOverride?: SwitchProfile, role: KeyRole = 'alpha', modsOverride?: ModRackState) => {
      manualHoldCountRef.current = Math.max(0, manualHoldCountRef.current - 1);
      if (manualHoldCountRef.current > 0) return;
      const target = swOverride || activeSwitch;
      const activeMods = modsOverride || mods;
      const elapsed = performance.now() - lastStemDownAtRef.current;
      const minStrokeMs = 42;
      const runUpstroke = () => {
        pendingUpstrokeRef.current = null;
        if (manualHoldCountRef.current > 0) return;
        acousticEngine.triggerUpstroke(target, activeMods, getProviderFor(target), role);
      };
      if (elapsed < minStrokeMs) {
        if (pendingUpstrokeRef.current) window.clearTimeout(pendingUpstrokeRef.current);
        pendingUpstrokeRef.current = window.setTimeout(runUpstroke, Math.round(minStrokeMs - elapsed));
        return;
      }
      runUpstroke();
    },
    [activeSwitch, mods, getProviderFor]
  );

  return { currentPhase, recentEvents, getProviderFor, handleAudition, handleTypingBurst, handleStemDown, handleStemUp };
}
