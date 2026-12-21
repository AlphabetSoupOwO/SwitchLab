import { useId, useMemo } from 'react';
import { buildDualHelixPaths } from '../../utils/stemSvgMath';
import { DemoSvgDefs } from '../demos/DemoStagePrimitives';
import { useDemoPalette } from '../demos/demoTheme';

export type CraftArtworkId = 'board' | 'switch' | 'pefoam' | 'lube';

export function HomeCraftSvgArtwork({ id }: { id: CraftArtworkId }) {
  const uid = useId().replace(/:/g, '');
  const p = useDemoPalette();
  const helix = useMemo(() => buildDualHelixPaths(160, 108, 150, 9.5, 6), []);
  const sheenColor = p.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.45)';
  const subtlePanel = p.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(15,23,42,0.045)';
  const railTrack = p.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.1)';

  if (id === 'board') {
    return (
      <svg viewBox="0 0 320 190" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <DemoSvgDefs idPrefix={uid} p={p} />

        {/* Acoustic arc above deflected center key */}
        <g fill="none" strokeLinecap="round">
          <path d="M126 36 Q160 16 194 36" stroke={p.accent} strokeWidth="2" opacity="0.72" />
          <path d="M110 42 Q160 8 210 42" stroke={p.accent} strokeWidth="1.2" opacity="0.34" />
        </g>

        {/* Chassis walls & recessed acoustic floor */}
        <path
          d="M24 114 L44 114 L44 148 L276 148 L276 114 L296 114 L296 158 Q296 164 290 164 L30 164 Q24 164 24 158 Z"
          fill={`url(#${uid}-housing-bot)`}
          stroke={p.housingEdge}
          strokeWidth="1.3"
        />
        <rect x="46" y="138" width="228" height="8" rx="2" fill={`url(#${uid}-pcb)`} stroke={p.housingEdge} strokeWidth="0.9" />
        <rect x="46" y="138" width="228" height="8" rx="2" fill={`url(#${uid}-fr4-hatch)`} />

        {/* Poron gasket isolation strips */}
        <rect x="26" y="106" width="18" height="8" rx="2" fill={p.accent} opacity="0.9" />
        <rect x="276" y="106" width="18" height="8" rx="2" fill={p.accent} opacity="0.9" />

        {/* Unbent datum reference line */}
        <line x1="48" y1="106" x2="272" y2="106" stroke={p.neutralMid} strokeWidth="1" strokeDasharray="3 4" opacity="0.48" />

        {/* Flexible plate beam bending under center load */}
        <path d="M26 106 Q160 132 294 106" fill="none" stroke={`url(#${uid}-accent-v)`} strokeWidth="5.5" strokeLinecap="round" />

        {/* Three switches riding the flexed plate curve */}
        {[
          { cx: 94, y: 11.1, depress: 0, active: false },
          { cx: 160, y: 14.25, depress: 7, active: true },
          { cx: 226, y: 11.1, depress: 0, active: false },
        ].map(({ cx, y, depress, active }) => (
          <g key={cx} transform={`translate(${cx}, ${y})`}>
            <path d="M-21 86 L21 86 L18 102 L-18 102 Z" fill={`url(#${uid}-housing-bot)`} stroke={p.housingEdge} strokeWidth="1.1" />
            <path d="M-16 68 L16 68 L21 86 L-21 86 Z" fill={`url(#${uid}-housing-top)`} stroke={active ? p.accentStroke : p.housingEdge} strokeWidth="1.1" />
            <g transform={`translate(0, ${depress})`}>
              <rect x="-7" y="55" width="14" height="14" rx="1.5" fill={`url(#${uid}-stem)`} stroke={p.stemEdge} strokeWidth="0.9" />
              <path
                d="M-23 36 Q0 41 23 36 L27 57 L-27 57 Z"
                fill={`url(#${uid}-keycap)`}
                stroke={active ? p.accent : p.housingEdge}
                strokeWidth={active ? 1.5 : 1.15}
              />
              <line x1="-19" y1="39" x2="19" y2="39" stroke={sheenColor} strokeWidth="1.1" strokeLinecap="round" />
              {active && <line x1="-22" y1="54.5" x2="22" y2="54.5" stroke={p.accent} strokeWidth="1.4" opacity="0.85" strokeLinecap="round" />}
            </g>
          </g>
        ))}

        {/* Vertical flex measurement tick */}
        <line x1="160" y1="106" x2="160" y2="119" stroke={p.accent} strokeWidth="1.3" />
        <circle cx="160" cy="119" r="2.6" fill={p.accent} />

        {/* Subtle corner schematic ticks */}
        <text x="35" y="177" textAnchor="middle" fill={p.textSubtle} fontSize="7.2" fontFamily="JetBrains Mono, monospace">PORON</text>
        <text x="160" y="177" textAnchor="middle" fill={p.textMuted} fontSize="7.2" fontFamily="JetBrains Mono, monospace">PLATE FLEX · Δ 2.1 mm</text>
        <text x="285" y="177" textAnchor="middle" fill={p.textSubtle} fontSize="7.2" fontFamily="JetBrains Mono, monospace">PORON</text>
      </svg>
    );
  }

  if (id === 'switch') {
    return (
      <svg viewBox="0 0 320 190" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <DemoSvgDefs idPrefix={uid} p={p} />

        {/* Left vertical travel ruler aligned to keycap skirt */}
        <g opacity="0.88">
          <line x1="78" y1="40" x2="78" y2="72" stroke={p.neutralMid} strokeWidth="1.1" strokeOpacity="0.7" />
          <line x1="73" y1="40" x2="78" y2="40" stroke={p.textMuted} strokeWidth="1" />
          <line x1="71" y1="56" x2="80" y2="56" stroke={p.accent} strokeWidth="1.4" />
          <line x1="73" y1="72" x2="78" y2="72" stroke={p.textMuted} strokeWidth="1" />
          <polygon points="81,56 87,53 87,59" fill={p.accent} />
          <text x="69" y="58.5" textAnchor="end" fill={p.accent} fontSize="7.2" fontWeight="600" fontFamily="JetBrains Mono, monospace">2.0</text>
          <text x="69" y="74.5" textAnchor="end" fill={p.textSubtle} fontSize="6.8" fontFamily="JetBrains Mono, monospace">4.0</text>
        </g>

        {/* Seated FR4 hotswap PCB base */}
        <rect x="86" y="156" width="148" height="15" rx="2.5" fill={`url(#${uid}-pcb)`} stroke={p.housingEdge} strokeWidth="1.1" />
        <rect x="86" y="156" width="148" height="15" rx="2.5" fill={`url(#${uid}-fr4-hatch)`} />
        <rect x="155" y="150" width="10" height="20" rx="2" fill={p.neutralMid} opacity="0.8" />
        <rect x="122" y="150" width="4.5" height="19" rx="1" fill={`url(#${uid}-brass)`} />
        <rect x="193.5" y="150" width="4.5" height="19" rx="1" fill={`url(#${uid}-brass)`} />
        <circle cx="124.2" cy="163.5" r="3.6" fill={p.pcbPad} opacity="0.9" />
        <circle cx="195.7" cy="163.5" r="3.6" fill={p.pcbPad} opacity="0.9" />

        {/* Bottom housing shell & recessed spring cavity */}
        <path d="M100 106 L220 106 L212 150 L108 150 Z" fill={`url(#${uid}-housing-bot)`} stroke={p.housingEdge} strokeWidth="1.3" />
        <rect x="124" y="109" width="72" height="36" rx="3" fill={p.caseFill} fillOpacity="0.65" stroke={p.housingEdge} strokeOpacity="0.45" strokeWidth="0.9" />

        {/* Helical coiled spring */}
        <path d={helix.back} fill="none" stroke={p.neutralMid} strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
        <path d={helix.front} fill="none" stroke={p.neutralHigh} strokeWidth="2.1" strokeLinecap="round" />

        {/* Gold copper contact leaf pair + glow */}
        <path d="M196 146 L196 106 L191 92" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="2" strokeLinecap="round" opacity="0.72" />
        <path d="M191 146 L191 110 Q185 100 181 90" fill="none" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="185" cy="96" r="10" fill={`url(#${uid}-impact-glow)`} />
        <circle cx="185" cy="96" r="2.6" fill={p.accentBright} />

        {/* Moving stem body + cross neck + sculpted keycap */}
        <rect x="155" y="106" width="10" height="16" rx="1.8" fill={`url(#${uid}-stem)`} stroke={p.stemEdge} strokeWidth="0.85" />
        <rect x="142" y="54" width="36" height="54" rx="2.5" fill={`url(#${uid}-stem)`} stroke={p.stemEdge} strokeWidth="1.05" />
        <line x1="149" y1="60" x2="149" y2="102" stroke={p.neutralLow} strokeWidth="1.3" opacity="0.4" />
        <line x1="171" y1="60" x2="171" y2="102" stroke={p.neutralLow} strokeWidth="1.3" opacity="0.4" />
        <path d="M178 72 Q191 83 178 94 Z" fill={`url(#${uid}-stem)`} />
        <rect x="154" y="40" width="12" height="14" fill={`url(#${uid}-stem)`} stroke={p.stemEdge} strokeWidth="0.85" />
        <path d="M116 14 Q160 21 204 14 L214 43 L106 43 Z" fill={`url(#${uid}-keycap)`} stroke={p.housingEdge} strokeWidth="1.35" />
        <path d="M119 17 Q160 23 201 17" fill="none" stroke={sheenColor} strokeWidth="1.1" strokeLinecap="round" />

        {/* Cutaway translucent top housing window */}
        <path d="M112 72 L208 72 L220 106 L100 106 Z" fill={`url(#${uid}-housing-top)`} fillOpacity="0.28" stroke={p.housingEdge} strokeWidth="1.25" />
        <path d="M112 72 L130 72 L123 106 L100 106 Z" fill={`url(#${uid}-housing-top)`} fillOpacity="0.88" stroke={p.housingEdge} strokeWidth="1.05" />
        <path d="M190 72 L208 72 L220 106 L197 106 Z" fill={`url(#${uid}-housing-top)`} fillOpacity="0.88" stroke={p.housingEdge} strokeWidth="1.05" />

        {/* Minimal right callouts */}
        <g fontFamily="JetBrains Mono, monospace" fontSize="6.8" fill={p.textMuted}>
          <line x1="201" y1="96" x2="232" y2="96" stroke={p.neutralMid} strokeWidth="0.8" />
          <text x="236" y="98.2">LEAF</text>
          <line x1="216" y1="128" x2="232" y2="128" stroke={p.neutralMid} strokeWidth="0.8" />
          <text x="236" y="130.2">SPRING</text>
          <line x1="224" y1="163.5" x2="232" y2="163.5" stroke={p.neutralMid} strokeWidth="0.8" />
          <text x="236" y="165.7">PCB</text>
        </g>
      </svg>
    );
  }

  if (id === 'pefoam') {
    return (
      <svg viewBox="0 0 320 190" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <DemoSvgDefs idPrefix={uid} p={p} />

        {/* Symmetric acoustic pop waves outside switch */}
        <g fill="none" strokeLinecap="round">
          <path d="M74 88 Q52 64 70 40" stroke={p.accent} strokeWidth="2" opacity="0.85" />
          <path d="M60 95 Q32 62 56 30" stroke={p.accent} strokeWidth="1.2" opacity="0.4" />
          <path d="M180 88 Q202 64 184 40" stroke={p.accent} strokeWidth="2" opacity="0.85" />
          <path d="M194 95 Q222 62 198 30" stroke={p.accent} strokeWidth="1.2" opacity="0.4" />
        </g>

        {/* Impact glow on foam seam */}
        <ellipse cx="127" cy="126" rx="46" ry="9" fill={`url(#${uid}-impact-glow)`} />

        {/* 0.5mm closed-cell PE Foam layer */}
        <rect x="20" y="121" width="206" height="17" rx="2.5" fill={p.accentSoft} stroke={p.accent} strokeWidth="1.25" />
        <rect x="20" y="121" width="206" height="17" rx="2.5" fill={`url(#${uid}-foam-cells)`} />
        <text x="58" y="132" textAnchor="middle" fill={p.isDark ? p.accentBright : p.accentDeep} fontSize="6.7" fontWeight="600" fontFamily="JetBrains Mono, monospace">PE 0.5mm</text>

        {/* Hotswap PCB */}
        <rect x="20" y="143" width="206" height="20" rx="2.5" fill={`url(#${uid}-pcb)`} stroke={p.housingEdge} strokeWidth="1.2" />
        <rect x="20" y="143" width="206" height="20" rx="2.5" fill={`url(#${uid}-fr4-hatch)`} />
        <circle cx="107" cy="153" r="3.4" fill={p.pcbPad} opacity="0.9" />
        <circle cx="147" cy="153" r="3.4" fill={p.pcbPad} opacity="0.9" />
        <text x="58" y="155.5" textAnchor="middle" fill="#E2E8F0" fontSize="6.8" fontFamily="JetBrains Mono, monospace">FR4 PCB</text>

        {/* Switch body & copper pins */}
        <rect x="105" y="114" width="4" height="32" rx="1" fill={`url(#${uid}-brass)`} />
        <rect x="145" y="114" width="4" height="32" rx="1" fill={`url(#${uid}-brass)`} />
        <path d="M84 92 L170 92 L164 116 L90 116 Z" fill={`url(#${uid}-housing-bot)`} stroke={p.housingEdge} strokeWidth="1.25" />
        <path d="M92 70 L162 70 L170 92 L84 92 Z" fill={`url(#${uid}-housing-top)`} stroke={p.accentStroke} strokeWidth="1.25" />
        <rect x="115" y="54" width="24" height="17" rx="2" fill={`url(#${uid}-stem)`} stroke={p.stemEdge} strokeWidth="0.9" />
        <path d="M94 31 L160 31 L167 55 L87 55 Z" fill={`url(#${uid}-keycap)`} stroke={p.accent} strokeWidth="1.4" />
        <line x1="98" y1="34" x2="156" y2="34" stroke={sheenColor} strokeWidth="1.1" strokeLinecap="round" />

        {/* Miniature 3-band EQ spectrum card on right */}
        <g transform="translate(238, 30)">
          <rect x="0" y="0" width="66" height="133" rx="6" fill={subtlePanel} stroke={p.housingEdge} strokeWidth="1" />
          <text x="33" y="16" textAnchor="middle" fill={p.textMuted} fontSize="6.6" fontFamily="JetBrains Mono, monospace">EQ LIFT</text>
          {[
            { x: 9, h: 28, label: '0.3k', accent: false },
            { x: 27, h: 72, label: '2.3k', accent: true },
            { x: 45, h: 22, label: '6k', accent: false },
          ].map((bar) => (
            <g key={bar.label}>
              <rect x={bar.x} y={28} width="12" height="82" rx="2" fill={railTrack} />
              <rect x={bar.x} y={110 - bar.h} width="12" height={bar.h} rx="2" fill={bar.accent ? p.accent : p.neutralMid} opacity={bar.accent ? 0.96 : 0.56} />
              <text x={bar.x + 6} y="124" textAnchor="middle" fill={bar.accent ? p.accent : p.textSubtle} fontSize="6.4" fontFamily="JetBrains Mono, monospace">
                {bar.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 190" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
      <DemoSvgDefs idPrefix={uid} p={p} />

      {/* Housing rail wall + thin translucent PTFE coat */}
      <rect x="28" y="34" width="24" height="122" rx="3" fill={`url(#${uid}-housing-bot)`} stroke={p.housingEdge} strokeWidth="1.25" />
      <rect x="52" y="38" width="6.5" height="114" rx="2" fill={`url(#${uid}-accent-v)`} opacity="0.88" />

      {/* POM stem slider cutaway */}
      <rect x="64" y="48" width="32" height="92" rx="3" fill={`url(#${uid}-stem)`} stroke={p.stemEdge} strokeWidth="1.15" />
      <rect x="74" y="31" width="12" height="17" rx="1.5" fill={`url(#${uid}-stem)`} stroke={p.stemEdge} strokeWidth="0.95" />
      <line x1="72" y1="56" x2="72" y2="132" stroke={p.neutralLow} strokeWidth="1.2" opacity="0.32" />

      {/* Angled Krytox 205g0 applicator brush */}
      <g transform="translate(65, 74) rotate(-26)">
        <rect x="20" y="-3.2" width="38" height="6.4" rx="2.8" fill={`url(#${uid}-housing-top)`} stroke={p.housingEdge} strokeWidth="1" />
        <rect x="9" y="-2.5" width="12.5" height="5" rx="1" fill={p.neutralHigh} opacity="0.88" />
        <path d="M-2 -3 L10 -2.5 L10 2.5 L-2 3 Q-7 0 -2 -3 Z" fill={p.accent} opacity="0.95" />
      </g>

      {/* Dual glide telemetry panel comparing lubed vs dry rails */}
      <g transform="translate(142, 34)">
        <rect x="0" y="0" width="154" height="122" rx="6" fill={subtlePanel} stroke={p.housingEdge} strokeWidth="1" />

        <text x="14" y="20" fill={p.accent} fontSize="7" fontWeight="600" fontFamily="JetBrains Mono, monospace">LUBED · 205g0</text>
        <path d="M14 48 C34 26, 56 70, 77 48 C98 26, 120 70, 140 48" fill="none" stroke={p.accent} strokeWidth="2.3" strokeLinecap="round" />

        <line x1="14" y1="68" x2="140" y2="68" stroke={p.housingEdge} strokeWidth="0.8" />

        <text x="14" y="84" fill={p.textSubtle} fontSize="7" fontFamily="JetBrains Mono, monospace">STOCK · DRY RAIL</text>
        <path
          d="M14 102 L26 91 L37 110 L49 90 L61 111 L73 92 L85 109 L97 91 L109 110 L122 93 L140 102"
          fill="none"
          stroke={p.neutralMid}
          strokeWidth="1.5"
          strokeDasharray="3 2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
