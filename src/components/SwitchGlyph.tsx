import { memo, useId } from 'react';
import { useIsDarkTheme } from '../hooks/useThemeMode';
import type { SwitchProfile } from '../types/switch';
import { SwitchGlyphInternals } from './SwitchGlyphInternals';

interface SwitchGlyphProps {
  sw: SwitchProfile;
  size?: number;
  detailed?: boolean;
}

export const SwitchGlyph = memo(function SwitchGlyph({ sw, size = 48, detailed = false }: SwitchGlyphProps) {
  const uid = useId().replace(/:/g, '');
  const isDark = useIsDarkTheme();
  const isBox = sw.name.toLowerCase().includes('box');
  const isSilent = sw.type === 'silent';
  const isClicky = sw.type === 'clicky';
  const isTactile = sw.type === 'tactile';
  const isFivePin = sw.mountPins === '5-pin';

  const topGradId = `top-${uid}`;
  const botGradId = `bot-${uid}`;
  const stemGradId = `stem-${uid}`;
  const outlineStroke = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(15,23,42,0.28)';
  const pinStroke = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.26)';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label={`${sw.name} switch illustration`} className="shrink-0">
      {detailed && (
        <defs>
          <linearGradient id={topGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={sw.colors.topHousing} stopOpacity={Math.max(0.55, sw.colors.housingOpacity)} />
            <stop offset="100%" stopColor={isDark ? '#090B0E' : '#94A3B8'} stopOpacity={isDark ? '0.65' : '0.28'} />
          </linearGradient>
          <linearGradient id={botGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={sw.colors.bottomHousing} stopOpacity={Math.min(1, sw.colors.housingOpacity + 0.12)} />
            <stop offset="100%" stopColor={isDark ? '#050709' : '#64748B'} stopOpacity={isDark ? '0.92' : '0.35'} />
          </linearGradient>
          <linearGradient id={stemGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={sw.colors.stem} stopOpacity="1" />
            <stop offset="100%" stopColor={sw.colors.stem} stopOpacity={isDark ? '0.72' : '0.82'} />
          </linearGradient>
        </defs>
      )}

      <ellipse cx="32" cy="57" rx="20" ry="3.5" fill={isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.16)'} />
      <rect x="29.5" y="49" width="5" height="8" rx="1.5" fill="#64748B" />
      <rect x="21" y="49" width="2.5" height="7" rx="0.8" fill="#F59E0B" />
      <rect x="40.5" y="49" width="2.5" height="7" rx="0.8" fill="#D97706" />
      {isFivePin && (
        <>
          <rect x="16.5" y="49" width="2.2" height="5.5" rx="1" fill={sw.colors.bottomHousing} stroke={pinStroke} strokeWidth="0.6" />
          <rect x="45.3" y="49" width="2.2" height="5.5" rx="1" fill={sw.colors.bottomHousing} stroke={pinStroke} strokeWidth="0.6" />
        </>
      )}

      <path d="M12 34 L52 34 L48.5 49 L15.5 49 Z" fill={sw.colors.bottomHousing} fillOpacity={sw.colors.housingOpacity} stroke={outlineStroke} strokeWidth="1.2" />
      {detailed && <path d="M12 34 L52 34 L48.5 49 L15.5 49 Z" fill={`url(#${botGradId})`} opacity={isDark ? '0.45' : '0.28'} />}
      <rect x="10.5" y="32" width="43" height="3.2" rx="1" fill={sw.colors.bottomHousing} stroke={pinStroke} strokeWidth="0.9" />

      <path d="M17 19 L47 19 L52 32 L12 32 Z" fill={sw.colors.topHousing} fillOpacity={Math.max(0.35, sw.colors.housingOpacity - 0.12)} stroke={outlineStroke} strokeWidth="1.2" />
      {detailed && <path d="M17 19 L47 19 L52 32 L12 32 Z" fill={`url(#${topGradId})`} opacity={isDark ? '0.55' : '0.32'} />}
      <line x1="19" y1="20.5" x2="45" y2="20.5" stroke={isDark ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.55)'} strokeWidth="1" />
      <rect x="22" y="27.5" width="20" height="3" rx="1" fill={isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.14)'} />

      <SwitchGlyphInternals sw={sw} detailed={detailed} isBox={isBox} isSilent={isSilent} isClicky={isClicky} isTactile={isTactile} isDark={isDark} stemGradId={detailed ? stemGradId : undefined} />
    </svg>
  );
});
