import { useIsDarkTheme } from '../hooks/useThemeMode';
import type { SwitchProfile } from '../types/switch';

interface SwitchCrossSectionSvgProps {
  sw: SwitchProfile;
  stemOffsetPx: number;
  springScaleY: number;
  stemTransition: string;
  isTactileBump: boolean;
  isClickSnap: boolean;
  isBottoming: boolean;
  isTopping: boolean;
}

export function SwitchCrossSectionSvg({
  sw,
  stemOffsetPx,
  springScaleY,
  stemTransition,
  isTactileBump,
  isClickSnap,
  isBottoming,
  isTopping,
}: SwitchCrossSectionSvgProps) {
  const isDark = useIsDarkTheme();
  const housingStroke = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.28)';
  const stemStroke = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.34)';
  const clickIdleStroke = isDark ? '#CBD5E1' : '#64748B';
  const clickActiveStroke = isDark ? '#FDE68A' : '#C2590A';

  const hasActuationEffect = isTactileBump || isClickSnap;
  const leafPath = isClickSnap
    ? 'M148 164 L148 124 Q136 114 130 104'
    : isTactileBump
      ? 'M148 164 L148 124 Q139 116 134 107'
      : 'M148 164 L148 124 L140 108';

  const clickBarPath = isClickSnap ? 'M64 138 Q80 148 97 127' : 'M64 138 L94 138';

  return (
    <svg viewBox="0 0 220 220" className="w-full h-full overflow-visible pointer-events-none select-none" aria-hidden="true">
      <path d="M42 126 L178 126 L170 184 L50 184 Z" fill={sw.colors.bottomHousing} fillOpacity={sw.colors.housingOpacity} stroke={housingStroke} strokeWidth="1.5" />
      <rect x="106" y="184" width="8" height="16" rx="2" fill="#64748B" />
      <rect x="64" y="184" width="4" height="14" rx="1" fill="#D97706" />
      <rect x="152" y="184" width="4" height="14" rx="1" fill="#D97706" />

      {isBottoming && <ellipse cx="110" cy="176" rx="38" ry="7" fill="none" stroke="#F59E0B" strokeWidth="2.5" opacity="0.95" />}

      <path d="M54 78 L166 78 L178 126 L42 126 Z" fill={sw.colors.topHousing} fillOpacity={Math.max(0.32, sw.colors.housingOpacity - 0.18)} stroke={housingStroke} strokeWidth="1.5" />
      {isTopping && <line x1="68" y1="78" x2="152" y2="78" stroke={clickActiveStroke} strokeWidth="3" />}

      <g transform={`translate(110, 178) scale(1, ${springScaleY}) translate(-110, -178)`}>
        <path d="M99 178 L121 170 L99 162 L121 154 L99 146 L121 138 L99 130 L121 122 L110 116" fill="none" stroke={isBottoming ? '#F59E0B' : isDark ? '#94A3B8' : '#64748B'} strokeWidth="2.2" strokeLinejoin="round" />
      </g>

      <path
        d={leafPath}
        fill="none"
        stroke={isClickSnap ? clickActiveStroke : isTactileBump ? '#F59E0B' : '#D97706'}
        strokeWidth={isClickSnap ? '3' : '2.5'}
        strokeLinecap="round"
        style={{ transition: 'stroke 45ms ease-out' }}
      />

      {sw.type === 'clicky' && (
        <path
          d={clickBarPath}
          fill="none"
          stroke={isClickSnap ? clickActiveStroke : clickIdleStroke}
          strokeWidth={isClickSnap ? '3.2' : '2.4'}
          strokeLinecap="round"
        />
      )}

      {isTactileBump && (
        <g>
          <circle cx="134" cy="110" r="8" fill="rgba(245,158,11,0.16)" stroke="#F59E0B" strokeWidth="1.6" />
          <circle cx="134" cy="110" r="2.5" fill={isDark ? '#FDE68A' : '#D97706'} />
        </g>
      )}

      {isClickSnap && (
        <g>
          <circle cx="96" cy="127" r="14" fill="rgba(245,158,11,0.14)" stroke={clickActiveStroke} strokeWidth="1.4" opacity="0.72" />
          <circle cx="96" cy="127" r="8" fill="rgba(245,158,11,0.26)" stroke={clickActiveStroke} strokeWidth="2" />
          <circle cx="132" cy="108" r="7" fill="rgba(245,158,11,0.2)" stroke="#F59E0B" strokeWidth="1.6" />
        </g>
      )}

      <g
        style={{
          transform: `translateY(${stemOffsetPx}px)${isClickSnap ? ' rotate(-0.8deg)' : ''}`,
          transformOrigin: '110px 90px',
          transition: stemTransition,
          willChange: 'transform',
        }}
      >
        <rect x="92" y="62" width="36" height="68" rx="3" fill={sw.colors.stem} stroke={stemStroke} strokeWidth="1.2" />
        <rect x="106" y="130" width="8" height="16" rx="2" fill={sw.colors.stem} />
        <path
          d={sw.type === 'tactile' ? 'M128 84 L138 95 L128 106 Z' : sw.type === 'clicky' ? 'M128 81 L141 92 L128 104 Z' : 'M128 84 L133 95 L128 105 Z'}
          fill={sw.colors.stem}
        />
        {sw.type === 'clicky' && <path d="M92 98 L84 108 L92 118 Z" fill={sw.colors.stem} opacity="0.95" />}
        <rect x="105" y="45" width="10" height="17" fill={sw.colors.stem} />
        <path
          d="M64 16 L156 16 L166 47 L54 47 Z"
          fill={isDark ? '#1E232B' : '#334155'}
          stroke={isBottoming ? '#F59E0B' : hasActuationEffect ? clickActiveStroke : isDark ? 'rgba(255,255,255,0.25)' : 'rgba(15,23,42,0.45)'}
          strokeWidth={isClickSnap ? '2.1' : '1.6'}
        />
        <line x1="68" y1="18.5" x2="152" y2="18.5" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeLinecap="round" />
        <text x="110" y="35" textAnchor="middle" fill="#E8EDF3" fontSize="10" fontFamily="JetBrains Mono, monospace">
          TEST KEY
        </text>
      </g>
    </svg>
  );
}
