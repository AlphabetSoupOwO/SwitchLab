import { useEffect, useState } from 'react';

export function useIsDesktop(minWidthPx = 1024): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia(`(min-width: ${minWidthPx}px)`).matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${minWidthPx}px)`);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [minWidthPx]);

  return matches;
}
