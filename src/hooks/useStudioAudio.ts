import { useCallback, useEffect, useRef } from 'react';
import { acousticEngine, type KeyRole } from '../audio/acousticEngine';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { resetAcousticVisualPhases, setAcousticManualHold } from './useAcousticPhase';

export function useStudioAudio(
  activeSwitch: SwitchProfile,
  activeProviderId: string,
  mods: ModRackState,
  activeTab: string,
  onSelectSwitch: (id: string) => void,
  onSelectProvider: (id: string) => void
) {
  const manualHoldCountRef = useRef<number>(0);
  const lastStemDownAtRef = useRef<number>(0);
  const pendingUpstrokeRef = useRef<number | null>(null);

  const clearPendingUpstroke = useCallback(() => {
    if (pendingUpstrokeRef.current) {
      window.clearTimeout(pendingUpstrokeRef.current);
      pendingUpstrokeRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleWindowBlur = () => {
      if (manualHoldCountRef.current > 0) {
        manualHoldCountRef.current = 0;
        clearPendingUpstroke();
        resetAcousticVisualPhases();
      }
    };
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      clearPendingUpstroke();
    };
  }, [clearPendingUpstroke]);

  useEffect(() => {
    manualHoldCountRef.current = 0;
    acousticEngine.stopActiveSequences();
    clearPendingUpstroke();
    resetAcousticVisualPhases();
  }, [activeTab, clearPendingUpstroke]);

  const getProviderFor = useCallback(
    (sw: SwitchProfile, providerId?: string) => sw.providers.find((p) => p.providerId === (providerId || activeProviderId)) || sw.providers[0],
    [activeProviderId]
  );

  const handleAudition = useCallback(
    (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => {
      manualHoldCountRef.current = 0;
      setAcousticManualHold(false);
      onSelectSwitch(sw.id);
      if (providerId) onSelectProvider(providerId);
      acousticEngine.playAuditionCycle(sw, modsOverride || mods, getProviderFor(sw, providerId));
    },
    [mods, getProviderFor, onSelectSwitch, onSelectProvider]
  );

  const handleTypingBurst = useCallback(
    (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => {
      manualHoldCountRef.current = 0;
      setAcousticManualHold(false);
      onSelectSwitch(sw.id);
      if (providerId) onSelectProvider(providerId);
      acousticEngine.playTypingBurst(sw, modsOverride || mods, getProviderFor(sw, providerId));
    },
    [mods, getProviderFor, onSelectSwitch, onSelectProvider]
  );

  const handleStemDown = useCallback(
    (swOverride?: SwitchProfile, role: KeyRole = 'alpha', modsOverride?: ModRackState) => {
      clearPendingUpstroke();
      lastStemDownAtRef.current = performance.now();
      manualHoldCountRef.current += 1;
      setAcousticManualHold(true);
      if (manualHoldCountRef.current === 1) {
        acousticEngine.stopActiveSequences();
      }
      const target = swOverride || activeSwitch;
      acousticEngine.triggerDownstroke(target, modsOverride || mods, getProviderFor(target), role);
    },
    [activeSwitch, mods, getProviderFor, clearPendingUpstroke]
  );

  const handleStemUp = useCallback(
    (swOverride?: SwitchProfile, role: KeyRole = 'alpha', modsOverride?: ModRackState) => {
      manualHoldCountRef.current = Math.max(0, manualHoldCountRef.current - 1);
      if (manualHoldCountRef.current > 0) return;
      setAcousticManualHold(false);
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
        clearPendingUpstroke();
        pendingUpstrokeRef.current = window.setTimeout(runUpstroke, Math.round(minStrokeMs - elapsed));
        return;
      }
      runUpstroke();
    },
    [activeSwitch, mods, getProviderFor, clearPendingUpstroke]
  );

  return { getProviderFor, handleAudition, handleTypingBurst, handleStemDown, handleStemUp };
}
