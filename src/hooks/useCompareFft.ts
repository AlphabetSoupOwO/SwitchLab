import { useCallback, useEffect, useRef, useState } from 'react';
import { acousticEngine } from '../audio/acousticEngine';
import type { ModRackState, SwitchProfile } from '../types/switch';

export function useCompareFft(onAudition: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void) {
  const [liveFfts, setLiveFfts] = useState<Record<string, number[] | null>>({});
  const timersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((id) => window.clearTimeout(id));
      timersRef.current = {};
    };
  }, []);

  const auditionSlot = useCallback(
    (slotUid: string, sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => {
      onAudition(sw, providerId, modsOverride);
      if (timersRef.current[slotUid]) window.clearTimeout(timersRef.current[slotUid]);
      timersRef.current[slotUid] = window.setTimeout(() => {
        delete timersRef.current[slotUid];
        const snap = acousticEngine.captureSpectrumSnapshot();
        if (snap) setLiveFfts((prev) => ({ ...prev, [slotUid]: snap }));
      }, 65);
    },
    [onAudition]
  );

  return { liveFfts, auditionSlot };
}
