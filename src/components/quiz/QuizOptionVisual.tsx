import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { QuizAnswers } from '../../types/switch';

export function QuizOptionVisual({ stepKey, value }: { stepKey: keyof QuizAnswers; value: string }) {
  const isDark = useIsDarkTheme();
  const amber = isDark ? '#F59E0B' : '#B45309';
  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const track = isDark ? '#1A1E25' : '#C6D0DC';
  const mutedBar = isDark ? '#1E293B' : '#94A3B8';
  const baseLine = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.18)';

  if (stepKey === 'soundGoal') {
    const heights: Record<string, number[]> = {
      thock: [24, 20, 11, 6, 4], clack: [8, 12, 22, 24, 16], marbly: [12, 14, 15, 25, 10],
      creamy: [18, 20, 17, 13, 8], muted: [7, 6, 4, 3, 2], crisp: [7, 10, 14, 20, 25],
    };
    const bars = heights[value] || [14, 14, 14, 14, 14];
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {bars.map((h, i) => <rect key={i} x={4 + i * 15} y={28 - h} width="10" height={h} rx="1.5" fill={i < 2 ? amber : cyan} opacity={0.88} />)}
      </svg>
    );
  }

  if (stepKey === 'feelType') {
    const path = value === 'linear' ? 'M6 25 L74 6' : value === 'tactile' ? 'M6 25 Q28 4 40 16 L74 6' : value === 'clicky' ? 'M6 25 L34 5 L42 20 L74 6' : 'M6 25 Q38 14 74 6';
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <line x1="6" y1="26" x2="74" y2="26" stroke={baseLine} />
        <path d={path} fill="none" stroke={cyan} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (stepKey === 'weightClass') {
    const pct = value === 'feather' ? 0.25 : value === 'light' ? 0.48 : value === 'medium' ? 0.72 : 0.96;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="6" y="10" width="68" height="10" rx="2" fill={track} />
        <rect x="6" y="10" width={68 * pct} height="10" rx="2" fill={amber} />
      </svg>
    );
  }

  if (stepKey === 'travelStyle') {
    const travelW = value === 'short-pole' ? 44 : value === 'standard' ? 66 : value === 'speed' ? 52 : 58;
    const actX = value === 'speed' ? 18 : 34;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="6" y="12" width="68" height="6" rx="2" fill={track} />
        <rect x="6" y="12" width={travelW} height="6" rx="2" fill={cyan} />
        <line x1={actX} y1="6" x2={actX} y2="24" stroke={amber} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (stepKey === 'sessionUse') {
    const bars = value === 'marathon' ? [14, 15, 14, 15, 14] : value === 'burst-gaming' ? [24, 9, 25, 8, 24] : value === 'precision-cadence' ? [20, 12, 20, 12, 20] : [14, 18, 16, 20, 15];
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {bars.map((h, i) => <rect key={i} x={6 + i * 14} y={27 - h} width="8" height={h} rx="1.5" fill={i % 2 === 0 ? amber : cyan} />)}
      </svg>
    );
  }

  if (stepKey === 'materialPref') {
    const topFill = value === 'nylon' ? (isDark ? '#27272A' : '#334155') : value === 'balanced' ? (isDark ? '#CBD5E1' : '#94A3B8') : amber;
    const stemH = value === 'long-pole' ? 20 : 14;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="20" y="15" width="40" height="11" rx="2" fill={isDark ? '#334155' : '#475569'} />
        <rect x="24" y="8" width="32" height="7" rx="1.5" fill={topFill} opacity={0.85} />
        <rect x="36" y={28 - stemH} width="8" height={stemH} rx="1.5" fill={cyan} />
      </svg>
    );
  }

  if (stepKey === 'boardContext') {
    const flexCurve = value === 'flex-gasket' ? 'M8 15 Q40 23 72 15' : value === 'rigid-top' ? 'M8 15 L72 15' : 'M8 15 Q40 18 72 15';
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="8" y="21" width="64" height="5" rx="1.5" fill={track} />
        <path d={flexCurve} fill="none" stroke={value === 'rigid-top' ? amber : cyan} strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (stepKey === 'environment') {
    const bars = value === 'office' ? 1 : value === 'streamer' ? 2 : value === 'gaming' ? 3 : 4;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <rect key={i} x={10 + i * 16} y={22 - i * 4} width="10" height={6 + i * 4} rx="1.5" fill={i < bars ? (bars === 1 ? cyan : amber) : mutedBar} />)}
      </svg>
    );
  }

  if (stepKey === 'budgetStance') {
    const count = value === 'budget' ? 1 : value === 'balanced' ? 2 : value === 'no-limit' ? 4 : 3;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={16 + i * 16} cy="15" r="5" fill={i < count ? amber : track} />)}
      </svg>
    );
  }

  const layers = value === 'stock' ? 1 : value === 'light-tune' ? 2 : 4;
  return (
    <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
      {Array.from({ length: layers }).map((_, i) => <rect key={i} x="12" y={22 - i * 5} width="56" height="3.5" rx="1" fill={i % 2 === 0 ? amber : cyan} />)}
    </svg>
  );
}
