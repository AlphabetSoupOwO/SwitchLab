import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { QuizAnswers } from '../../types/switch';

export function QuizOptionVisual({
  stepKey,
  value,
  active = false,
  previewing = false,
}: {
  stepKey: keyof QuizAnswers;
  value: string;
  active?: boolean;
  previewing?: boolean;
}) {
  const isDark = useIsDarkTheme();
  const isWarm = active || previewing;

  const primary = isWarm
    ? (previewing ? (isDark ? '#FBBF24' : '#D97706') : (isDark ? '#F59E0B' : '#B45309'))
    : (isDark ? '#64748B' : '#475569');
  const secondary = isWarm
    ? (isDark ? '#D97706' : '#C2590A')
    : (isDark ? '#475569' : '#94A3B8');
  const track = isDark ? '#1A1E25' : '#C6D0DC';
  const mutedBar = isDark ? '#252B35' : '#CBD5E1';
  const baseLine = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.18)';

  const hoverFill = !isWarm ? 'transition-all duration-150 group-hover:opacity-100 opacity-85' : 'transition-all duration-150';
  const hoverFillSoft = !isWarm ? 'transition-all duration-150 group-hover:opacity-95 opacity-80' : 'transition-all duration-150';
  const hoverStroke = !isWarm ? 'transition-all duration-150 group-hover:opacity-100 opacity-85' : 'transition-all duration-150';

  if (stepKey === 'soundGoal') {
    const heights: Record<string, number[]> = {
      thock: [24, 20, 11, 6, 4], clack: [8, 12, 22, 24, 16], marbly: [12, 14, 15, 25, 10],
      creamy: [18, 20, 17, 13, 8], muted: [7, 6, 4, 3, 2], crisp: [7, 10, 14, 20, 25],
    };
    const bars = heights[value] || [14, 14, 14, 14, 14];
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {bars.map((h, i) => (
          <rect
            key={i}
            x={4 + i * 15}
            y={28 - h}
            width="10"
            height={h}
            rx="1.5"
            fill={i < 2 ? primary : secondary}
            className={i < 2 ? hoverFill : hoverFillSoft}
          />
        ))}
      </svg>
    );
  }

  if (stepKey === 'feelType') {
    const path = value === 'linear' ? 'M6 25 L74 6' : value === 'tactile' ? 'M6 25 Q28 4 40 16 L74 6' : value === 'clicky' ? 'M6 25 L34 5 L42 20 L74 6' : 'M6 25 Q38 14 74 6';
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <line x1="6" y1="26" x2="74" y2="26" stroke={baseLine} />
        <path d={path} fill="none" stroke={primary} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={hoverStroke} />
      </svg>
    );
  }

  if (stepKey === 'weightClass') {
    const pct = value === 'feather' ? 0.25 : value === 'light' ? 0.48 : value === 'medium' ? 0.72 : 0.96;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="6" y="10" width="68" height="10" rx="2" fill={track} />
        <rect x="6" y="10" width={68 * pct} height="10" rx="2" fill={primary} className={hoverFill} />
      </svg>
    );
  }

  if (stepKey === 'travelStyle') {
    const travelW = value === 'short-pole' ? 44 : value === 'standard' ? 66 : value === 'speed' ? 52 : 58;
    const actX = value === 'speed' ? 18 : 34;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="6" y="12" width="68" height="6" rx="2" fill={track} />
        <rect x="6" y="12" width={travelW} height="6" rx="2" fill={secondary} className={hoverFillSoft} />
        <line x1={actX} y1="6" x2={actX} y2="24" stroke={primary} strokeWidth="2" strokeLinecap="round" className={hoverStroke} />
      </svg>
    );
  }

  if (stepKey === 'sessionUse') {
    const bars = value === 'marathon' ? [14, 15, 14, 15, 14] : value === 'burst-gaming' ? [24, 9, 25, 8, 24] : value === 'precision-cadence' ? [20, 12, 20, 12, 20] : [14, 18, 16, 20, 15];
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {bars.map((h, i) => (
          <rect key={i} x={6 + i * 14} y={27 - h} width="8" height={h} rx="1.5" fill={i % 2 === 0 ? primary : secondary} className={i % 2 === 0 ? hoverFill : hoverFillSoft} />
        ))}
      </svg>
    );
  }

  if (stepKey === 'materialPref') {
    const topFill = value === 'nylon' ? (isDark ? '#27272A' : '#334155') : value === 'balanced' ? (isDark ? '#9CA3AF' : '#64748B') : primary;
    const stemH = value === 'long-pole' ? 20 : 14;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="20" y="15" width="40" height="11" rx="2" fill={isDark ? '#333B48' : '#475569'} />
        <rect x="24" y="8" width="32" height="7" rx="1.5" fill={topFill} opacity={0.88} className={value === 'long-pole' ? hoverFill : undefined} />
        <rect x="36" y={28 - stemH} width="8" height={stemH} rx="1.5" fill={isWarm ? primary : secondary} className={hoverFill} />
      </svg>
    );
  }

  if (stepKey === 'boardContext') {
    const flexCurve = value === 'flex-gasket' ? 'M8 15 Q40 23 72 15' : value === 'rigid-top' ? 'M8 15 L72 15' : 'M8 15 Q40 18 72 15';
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        <rect x="8" y="21" width="64" height="5" rx="1.5" fill={track} />
        <path d={flexCurve} fill="none" stroke={primary} strokeWidth="2.8" strokeLinecap="round" className={hoverStroke} />
      </svg>
    );
  }

  if (stepKey === 'environment') {
    const bars = value === 'office' ? 1 : value === 'streamer' ? 2 : value === 'gaming' ? 3 : 4;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={10 + i * 16} y={22 - i * 4} width="10" height={6 + i * 4} rx="1.5" fill={i < bars ? primary : mutedBar} className={i < bars ? hoverFill : undefined} />
        ))}
      </svg>
    );
  }

  if (stepKey === 'budgetStance') {
    const count = value === 'budget' ? 1 : value === 'balanced' ? 2 : value === 'no-limit' ? 4 : 3;
    return (
      <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={16 + i * 16} cy="15" r="4.5" fill={i < count ? primary : track} className={i < count ? hoverFill : undefined} />
        ))}
      </svg>
    );
  }

  const layers = value === 'stock' ? 1 : value === 'light-tune' ? 2 : 4;
  return (
    <svg viewBox="0 0 80 30" className="w-16 h-7 shrink-0" aria-hidden="true">
      {Array.from({ length: layers }).map((_, i) => (
        <rect key={i} x="12" y={22 - i * 5} width="56" height="3.5" rx="1" fill={i % 2 === 0 ? primary : secondary} className={i % 2 === 0 ? hoverFill : hoverFillSoft} />
      ))}
    </svg>
  );
}
