import { useId, useMemo } from 'react';
import type { SwitchProfile } from '../types/switch';
import { buildDualHelixPaths, getAcousticWaveMetrics } from '../utils/stemSvgMath';
import { useDemoPalette } from './demos/demoTheme';
import { SwitchCrossSectionDefs } from './SwitchCrossSectionDefs';

interface SwitchCrossSectionSvgProps {
  sw: SwitchProfile;
  stemOffsetPx: number;
  springScaleY: number;
  stemTransition: string;
  isTactileBump: boolean;
  isClickSnap: boolean;
  isBottoming: boolean;
  isTopping: boolean;
  compact?: boolean;
}

const CX = 136;

export function SwitchCrossSectionSvg({
  sw,
  stemOffsetPx,
  springScaleY,
  stemTransition,
  isTactileBump,
  isClickSnap,
  isBottoming,
  isTopping,
  compact = false,
}: SwitchCrossSectionSvgProps) {
  const uid = useId().replace(/:/g, '');
  const p = useDemoPalette();

  const { safeTotal, actuationRatio, isLongPole } = useMemo(
    () => getAcousticWaveMetrics(sw.totalTravel, sw.preTravel),
    [sw.totalTravel, sw.preTravel]
  );
  const helix = useMemo(() => buildDualHelixPaths(CX, 132, 186, 12.5, 7), []);

  const topOpacity = Math.min(0.36, Math.max(0.16, sw.colors.housingOpacity * 0.38));
  const hasActuationEffect = isTactileBump || isClickSnap;
  const actY = 50 + actuationRatio * 34;
  const stemStroke = p.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.34)';
  const silentPadFill = p.isDark ? '#64748B' : '#94A3B8';

  const flexLeafPath = isClickSnap
    ? `M176 184 L176 138 Q168 126 164 114`
    : isTactileBump
      ? `M176 184 L176 138 Q170 128 167 116`
      : `M176 184 L176 138 L172 117`;

  const clickBarPath = isClickSnap ? `M88 151 Q102 162 116 141` : `M88 151 L115 151`;

  return (
    <svg
      viewBox={compact ? '22 2 224 220' : '-10 -2 280 238'}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full overflow-visible pointer-events-none select-none"
      aria-hidden="true"
    >
      <SwitchCrossSectionDefs idPrefix={uid} sw={sw} p={p} />

      {/* Integrated left millimeter travel ruler aligned 1:1 with keycap skirt */}
      <g opacity={compact ? 0.78 : 0.96}>
        <line x1="34" y1="50" x2="34" y2="84" stroke={p.neutralMid} strokeWidth="1.1" strokeOpacity="0.8" />
        <line x1="29" y1="50" x2="34" y2="50" stroke={p.textMuted} strokeWidth="1" />
        <line x1="29" y1="84" x2="34" y2="84" stroke={isBottoming ? p.accent : p.textMuted} strokeWidth={isBottoming ? 1.5 : 1} />
        <line x1="27" y1={actY} x2="36" y2={actY} stroke={p.accent} strokeWidth="1.4" opacity={hasActuationEffect ? 1 : 0.8} />
        <polygon points={`36,${50 + stemOffsetPx} 42,${47 + stemOffsetPx} 42,${53 + stemOffsetPx}`} fill={p.accent} style={{ transition: stemTransition }} />
        {!compact && (
          <>
            <text x="22" y="52.5" textAnchor="end" fill={p.textMuted} fontSize="7.4" fontFamily="JetBrains Mono, monospace">0.0</text>
            <text x="21" y={actY + 2.5} textAnchor="end" fill={p.accent} fontSize="7.2" fontWeight="600" fontFamily="JetBrains Mono, monospace">{sw.preTravel.toFixed(1)}</text>
            <text x="22" y="86.5" textAnchor="end" fill={p.textMuted} fontSize="7.4" fontFamily="JetBrains Mono, monospace">{safeTotal.toFixed(1)}</text>
          </>
        )}
      </g>

      {/* Seated Hotswap PCB strip & beveled 5-pin footprint */}
      <rect x="48" y="200" width="176" height="16" rx="2.5" fill={`url(#${uid}-pcb)`} stroke={p.housingEdge} strokeWidth="1.1" />
      <rect x="48" y="200" width="176" height="16" rx="2.5" fill={`url(#${uid}-fr4)`} />
      <line x1="52" y1="201.5" x2="220" y2="201.5" stroke={p.neutralHigh} strokeOpacity="0.16" strokeWidth="0.8" />
      <rect x="131" y="194" width="10" height="23" rx="2" fill={p.neutralMid} opacity="0.85" />
      <rect x="92" y="194" width="4.5" height="21" rx="1.2" fill={`url(#${uid}-copper)`} />
      <rect x="175.5" y="194" width="4.5" height="21" rx="1.2" fill={`url(#${uid}-copper)`} />
      <circle cx="94.25" cy="208" r="4.2" fill={p.pcbPad} opacity="0.88" />
      <circle cx="177.75" cy="208" r="4.2" fill={p.pcbPad} opacity="0.88" />
      <circle cx="94.25" cy="208" r="1.9" fill={p.accentInk} />
      <circle cx="177.75" cy="208" r="1.9" fill={p.accentInk} />

      {/* Bottom housing shell + snap rim + recessed acoustic cavity */}
      <path d="M64 136 L208 136 L198 194 L74 194 Z" fill={`url(#${uid}-bot-housing)`} fillOpacity={Math.max(0.76, sw.colors.housingOpacity)} stroke={p.housingEdge} strokeWidth="1.4" />
      <rect x="90" y="138" width="94" height="50" rx="4" fill={`url(#${uid}-cavity)`} stroke={p.housingEdge} strokeOpacity="0.52" strokeWidth="0.9" />
      <rect x="128" y="172" width="16" height="16" rx="2" fill={p.neutralLow} opacity="0.8" />

      {/* Bottom-out floor impact glow */}
      {isBottoming && (
        <g>
          <ellipse cx={CX} cy="186" rx="44" ry="11" fill={`url(#${uid}-impact-glow)`} />
          <line x1="98" y1="187.5" x2="174" y2="187.5" stroke={p.accentBright} strokeWidth="2.4" strokeLinecap="round" opacity="0.92" />
        </g>
      )}

      {/* Dual-layer helical coiled spring anchored to spring well floor */}
      <g transform={`translate(${CX}, 186) scale(1, ${springScaleY}) translate(-${CX}, -186)`} style={{ transition: stemTransition }}>
        <path d={helix.back} fill="none" stroke={p.isDark ? '#475569' : '#64748B'} strokeWidth="2.1" strokeLinecap="round" opacity="0.65" />
        <path d={helix.front} fill="none" stroke={isBottoming ? p.accent : p.neutralHigh} strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Two-part gold-plated copper contact leaf pair */}
      <path d="M180 184 L180 132 L176 117" fill="none" stroke={`url(#${uid}-copper)`} strokeWidth="2.2" strokeLinecap="round" opacity="0.72" />
      <path
        d={flexLeafPath}
        fill="none"
        stroke={isClickSnap ? p.accentBright : isTactileBump ? p.accent : `url(#${uid}-copper)`}
        strokeWidth={isClickSnap ? '2.8' : '2.4'}
        strokeLinecap="round"
        style={{ transition: 'stroke 45ms ease-out' }}
      />
      <circle cx="177.5" cy="122" r="2.2" fill={p.accentBright} opacity="0.85" />
      <circle cx={isClickSnap ? 166.5 : isTactileBump ? 169 : 173} cy="122" r="2.2" fill={hasActuationEffect ? p.accentBright : p.accent} />

      {/* Click-bar assembly for clicky switches */}
      {sw.type === 'clicky' && (
        <g>
          <rect x="82" y="146" width="9" height="10" rx="1.5" fill={p.neutralMid} stroke={p.housingEdge} strokeWidth="0.8" />
          <path d={clickBarPath} fill="none" stroke={isClickSnap ? p.accentBright : p.neutralHigh} strokeWidth={isClickSnap ? '3' : '2.3'} strokeLinecap="round" />
        </g>
      )}

      {/* Moving precision stem + sculpted keycap cutaway */}
      <g
        style={{
          transform: `translateY(${stemOffsetPx}px)${isClickSnap ? ' rotate(-0.6deg)' : ''}`,
          transformOrigin: `${CX}px 98px`,
          transition: stemTransition,
          willChange: 'transform',
        }}
      >
        {/* Center stem pole (extended on long-pole switches) */}
        <rect x="130.5" y="138" width="11" height={isLongPole ? 18 : 14} rx="2" fill={`url(#${uid}-stem)`} stroke={stemStroke} strokeWidth="0.9" />
        {/* Slider main body with guide channels */}
        <rect x="114" y="68" width="44" height="72" rx="3" fill={`url(#${uid}-stem)`} stroke={stemStroke} strokeWidth="1.1" />
        <line x1="122" y1="74" x2="122" y2="134" stroke={p.isDark ? 'rgba(0,0,0,0.22)' : 'rgba(15,23,42,0.12)'} strokeWidth="1.6" />
        <line x1="150" y1="74" x2="150" y2="134" stroke={p.isDark ? 'rgba(0,0,0,0.22)' : 'rgba(15,23,42,0.12)'} strokeWidth="1.6" />

        {/* Type-accurate actuation cam leg */}
        <path
          d={
            sw.type === 'tactile'
              ? 'M158 92 Q173 105 158 118 Z'
              : sw.type === 'clicky'
                ? 'M158 89 Q175 102 158 115 Z'
                : 'M158 94 L163 106 L158 117 Z'
          }
          fill={`url(#${uid}-stem)`}
        />
        {sw.type === 'clicky' && <path d="M114 106 L103 116 L114 126 Z" fill={`url(#${uid}-stem)`} opacity="0.95" />}

        {/* Elastomer dampener pads for silent switches */}
        {sw.type === 'silent' && (
          <g>
            <rect x="112" y="72" width="5" height="9" rx="2" fill={silentPadFill} stroke={isTopping ? p.accent : p.housingEdge} strokeWidth="0.8" />
            <rect x="155" y="72" width="5" height="9" rx="2" fill={silentPadFill} stroke={isTopping ? p.accent : p.housingEdge} strokeWidth="0.8" />
            <rect x="112" y="131" width="5" height="9" rx="2" fill={silentPadFill} stroke={isBottoming ? p.accent : p.housingEdge} strokeWidth="0.8" />
            <rect x="155" y="131" width="5" height="9" rx="2" fill={silentPadFill} stroke={isBottoming ? p.accent : p.housingEdge} strokeWidth="0.8" />
          </g>
        )}

        {/* MX cross-stem neck & keycap mounting socket */}
        <rect x="129.5" y="48" width="13" height="20" fill={`url(#${uid}-stem)`} stroke={stemStroke} strokeWidth="0.9" />
        <rect x="123" y="44" width="26" height="8" rx="1.5" fill={p.keycapSide} stroke={p.housingEdge} strokeWidth="0.9" />

        {/* Sculpted Cherry/OEM profile keycap shell with concave top scoop */}
        <path
          d="M84 14 Q136 22 188 14 L201 49 L71 49 Z"
          fill={`url(#${uid}-keycap)`}
          stroke={isBottoming ? p.accent : hasActuationEffect ? p.accentBright : p.housingEdge}
          strokeWidth={isBottoming || isClickSnap ? '1.9' : '1.4'}
        />
        <path d="M84 14 Q136 22 188 14 L182 26 Q136 31 90 26 Z" fill={`url(#${uid}-glass-sheen)`} />
        <path d="M87 16.5 Q136 23.5 185 16.5" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="76" y1="46.5" x2="196" y2="46.5" stroke={p.accent} strokeOpacity={isBottoming ? 0.85 : 0.25} strokeWidth="1.4" strokeLinecap="round" />
        <rect x="122" y="33" width="28" height="3.2" rx="1.6" fill={p.isDark ? '#E2E8F0' : '#F8FAFC'} opacity="0.72" />
      </g>

      {/* Cutaway top housing: solid bevel side walls + translucent glass front window */}
      <path d="M78 88 L98 88 L90 136 L64 136 Z" fill={`url(#${uid}-top-housing)`} fillOpacity={Math.max(0.78, sw.colors.housingOpacity)} stroke={p.housingEdge} strokeWidth="1.1" />
      <path d="M174 88 L194 88 L208 136 L182 136 Z" fill={`url(#${uid}-top-housing)`} fillOpacity={Math.max(0.78, sw.colors.housingOpacity)} stroke={p.housingEdge} strokeWidth="1.1" />
      <path d="M98 88 L174 88 L182 136 L90 136 Z" fill={`url(#${uid}-top-housing)`} fillOpacity={topOpacity} />
      <path d="M78 88 L194 88 L208 136 L64 136 Z" fill="none" stroke={p.housingEdge} strokeWidth="1.4" />
      <path d="M100 91 L126 91 L118 134 L93 134 Z" fill={`url(#${uid}-glass-sheen)`} opacity="0.72" />
      <rect x="108" y="84" width="56" height="6" rx="1.5" fill={`url(#${uid}-top-housing)`} fillOpacity="0.88" stroke={p.housingEdge} strokeWidth="1.1" />
      <rect x="61" y="132" width="6" height="9" rx="1.2" fill={p.neutralMid} opacity="0.75" />
      <rect x="205" y="132" width="6" height="9" rx="1.2" fill={p.neutralMid} opacity="0.75" />

      {/* Top-out return impact gleam */}
      {isTopping && (
        <line x1="88" y1="88" x2="184" y2="88" stroke={p.accentBright} strokeWidth="2.8" strokeLinecap="round" opacity="0.95" />
      )}

      {/* Actuation & click-snap acoustic spark rings rendered cleanly on top */}
      {isTactileBump && (
        <g>
          <circle cx="169" cy="119" r="14" fill={`url(#${uid}-spark-glow)`} />
          <circle cx="169" cy="119" r="7.5" fill="none" stroke={p.accent} strokeWidth="1.6" />
          <circle cx="169" cy="119" r="2.5" fill={p.accentBright} />
        </g>
      )}
      {isClickSnap && (
        <g>
          <circle cx="112" cy="142" r="18" fill={`url(#${uid}-spark-glow)`} />
          <circle cx="112" cy="142" r="10.5" fill="none" stroke={p.accentBright} strokeWidth="1.8" opacity="0.88" />
          <circle cx="167" cy="118" r="10" fill={`url(#${uid}-spark-glow)`} />
        </g>
      )}

      {/* Crisp right-side engineering callouts on non-compact view */}
      {!compact && (
        <g opacity="0.92" fontFamily="JetBrains Mono, monospace" fontSize="7" fill={p.textMuted}>
          <line x1="184" y1="122" x2="213" y2="122" stroke={p.neutralMid} strokeWidth="0.8" />
          <text x="216" y="124.2">LEAF</text>
          <line x1="196" y1="162" x2="213" y2="162" stroke={p.neutralMid} strokeWidth="0.8" />
          <text x="216" y="164.2">COIL</text>
          <line x1="200" y1="208" x2="213" y2="208" stroke={p.neutralMid} strokeWidth="0.8" />
          <text x="216" y="210.2">PCB</text>
        </g>
      )}
    </svg>
  );
}
