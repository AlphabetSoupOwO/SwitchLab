import type { SwitchProfile } from '../types/switch';
import type { DemoPalette } from './demos/demoTheme';
import { shadeHexColor } from '../utils/stemSvgMath';

interface SwitchCrossSectionDefsProps {
  idPrefix: string;
  sw: SwitchProfile;
  p: DemoPalette;
}

/**
 * Dynamic, theme-synced SVG gradients and patterns blending each switch's
 * actual polymer colors with SwitchLab's studio lighting standard.
 */
export function SwitchCrossSectionDefs({ idPrefix, sw, p }: SwitchCrossSectionDefsProps) {
  const topBase = sw.colors.topHousing || p.housingTop;
  const botBase = sw.colors.bottomHousing || p.housingBottom;
  const stemBase = sw.colors.stem || p.stemFill;

  return (
    <defs>
      <linearGradient id={`${idPrefix}-top-housing`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={shadeHexColor(topBase, p.isDark ? 0.18 : 0.22)} />
        <stop offset="55%" stopColor={topBase} />
        <stop offset="100%" stopColor={shadeHexColor(topBase, -0.22)} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-bot-housing`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={shadeHexColor(botBase, 0.08)} />
        <stop offset="100%" stopColor={shadeHexColor(botBase, -0.3)} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-cavity`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.isDark ? '#07090C' : '#1E293B'} stopOpacity={p.isDark ? 0.88 : 0.62} />
        <stop offset="100%" stopColor={p.isDark ? '#0C1016' : '#0F172A'} stopOpacity={p.isDark ? 0.94 : 0.72} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-stem`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={shadeHexColor(stemBase, -0.18)} />
        <stop offset="32%" stopColor={shadeHexColor(stemBase, 0.2)} />
        <stop offset="72%" stopColor={stemBase} />
        <stop offset="100%" stopColor={shadeHexColor(stemBase, -0.24)} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-keycap`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.keycapTop} />
        <stop offset="100%" stopColor={p.keycapSide} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-keycap-side`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={shadeHexColor(p.keycapSide, -0.15)} />
        <stop offset="50%" stopColor={p.keycapTop} stopOpacity="0.6" />
        <stop offset="100%" stopColor={shadeHexColor(p.keycapSide, -0.22)} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-copper`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="48%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#92400E" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-pcb`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.pcbFill} />
        <stop offset="100%" stopColor={p.caseFill} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-glass-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity={p.isDark ? 0.16 : 0.34} />
        <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.02" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity={p.isDark ? 0.08 : 0.16} />
      </linearGradient>

      <radialGradient id={`${idPrefix}-impact-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={p.accent} stopOpacity="0.65" />
        <stop offset="55%" stopColor={p.accent} stopOpacity="0.18" />
        <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`${idPrefix}-spark-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={p.accentBright} stopOpacity="0.9" />
        <stop offset="45%" stopColor={p.accent} stopOpacity="0.35" />
        <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
      </radialGradient>

      <pattern id={`${idPrefix}-fr4`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <line x1="0" y1="0" x2="0" y2="6" stroke={p.neutralHigh} strokeWidth="0.9" strokeOpacity="0.2" />
      </pattern>
    </defs>
  );
}
