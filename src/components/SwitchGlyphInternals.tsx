import type { SwitchProfile } from '../types/switch';

export function SwitchGlyphInternals({
  sw,
  detailed,
  isBox,
  isSilent,
  isClicky,
  isTactile,
  isDark = true,
  stemGradId,
}: {
  sw: SwitchProfile;
  detailed: boolean;
  isBox: boolean;
  isSilent: boolean;
  isClicky: boolean;
  isTactile: boolean;
  isDark?: boolean;
  stemGradId?: string;
}) {
  return (
    <>
      {detailed && (
        <g opacity={sw.colors.housingOpacity < 0.85 ? 0.9 : 0.45}>
          <path d="M28.5 47 L35.5 44 L28.5 41 L35.5 38 L28.5 35 L35.5 32 L32 29" fill="none" stroke={isDark ? '#CBD5E1' : '#475569'} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M42 47 L42 30 L38 26" fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
          {isClicky && <line x1="20" y1="38" x2="29" y2="35" stroke="#06B6D4" strokeWidth="1.8" strokeLinecap="round" />}
        </g>
      )}
      <rect x="24.5" y="12.5" width="15" height="8.5" rx="1.8" fill={detailed && stemGradId ? `url(#${stemGradId})` : sw.colors.stem} stroke={isDark ? 'rgba(255,255,255,0.32)' : 'rgba(15,23,42,0.28)'} strokeWidth="1.1" />
      {isSilent && (
        <>
          <rect x="23" y="14" width="2" height="5" rx="0.8" fill="#06B6D4" />
          <rect x="39" y="14" width="2" height="5" rx="0.8" fill="#06B6D4" />
        </>
      )}
      {isBox && <rect x="26.5" y="6.5" width="11" height="6.5" rx="1" fill="none" stroke={sw.colors.stem} strokeWidth="1.4" />}
      <rect x="30.6" y="6.8" width="2.8" height="6.8" rx="0.6" fill={sw.colors.stem} />
      <rect x="28" y="9" width="8" height="2.4" rx="0.6" fill={sw.colors.stem} />
      {detailed && (isTactile || isClicky) && <circle cx="45" cy="14" r="2.4" fill={isClicky ? '#06B6D4' : '#F59E0B'} />}
    </>
  );
}
