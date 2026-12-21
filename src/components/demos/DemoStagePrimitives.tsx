import type { DemoPalette } from './demoTheme';

/**
 * Shared SVG <defs> giving every animated visual demo unified gradients,
 * cellular foam textures, brushed housing surfaces, and warm amber lighting.
 */
export function DemoSvgDefs({ idPrefix, p }: { idPrefix: string; p: DemoPalette }) {
  return (
    <defs>
      <linearGradient id={`${idPrefix}-housing-top`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.housingTop} />
        <stop offset="100%" stopColor={p.housingBottom} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-housing-bot`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.housingBottom} />
        <stop offset="100%" stopColor={p.caseFill} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-keycap`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.keycapTop} />
        <stop offset="100%" stopColor={p.keycapSide} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-accent-v`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.accent} stopOpacity="0.95" />
        <stop offset="100%" stopColor={p.accentDeep} stopOpacity="0.88" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-accent-fade`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.accent} stopOpacity="0.28" />
        <stop offset="100%" stopColor={p.accent} stopOpacity="0.02" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-stem`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={p.stemFill} stopOpacity="0.92" />
        <stop offset="55%" stopColor={p.stemFill} />
        <stop offset="100%" stopColor={p.neutralHigh} stopOpacity={p.isDark ? 0.72 : 0.25} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-pcb`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={p.pcbFill} />
        <stop offset="100%" stopColor={p.caseFill} />
      </linearGradient>

      <linearGradient id={`${idPrefix}-brass`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={p.accentDeep} />
        <stop offset="48%" stopColor={p.accent} />
        <stop offset="100%" stopColor={p.accentDeep} />
      </linearGradient>

      <pattern id={`${idPrefix}-foam-cells`} width="8" height="8" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="0.9" fill={p.accent} fillOpacity={p.isDark ? 0.32 : 0.26} />
        <circle cx="6" cy="5.5" r="0.8" fill={p.accent} fillOpacity={p.isDark ? 0.22 : 0.18} />
      </pattern>

      <pattern id={`${idPrefix}-fr4-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <line x1="0" y1="0" x2="0" y2="6" stroke={p.neutralHigh} strokeWidth="1" strokeOpacity="0.24" />
      </pattern>

      <radialGradient id={`${idPrefix}-impact-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={p.accent} stopOpacity="0.45" />
        <stop offset="70%" stopColor={p.accent} stopOpacity="0.1" />
        <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}
