import { useState } from 'react';
import type { PlateMaterial } from '../../types/switch';
import { playDemoWithMods } from './demoAudio';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

const PLATES: Array<{
  id: PlateMaterial;
  label: string;
  flexPx: number;
  tag: string;
  tone: string;
  desc: string;
  thickness: number;
}> = [
  {
    id: 'pom',
    label: 'POM / PC',
    flexPx: 14,
    tag: 'SOFT FLEX · DEEP THOCK',
    tone: 'Soft, cushioned bounce',
    desc: 'Flexible polymer bends smoothly under every strike, soaking up sharp highs for a deep, rounded low-mid thock.',
    thickness: 6,
  },
  {
    id: 'fr4',
    label: 'FR4 / Alu',
    flexPx: 7,
    tag: 'BALANCED · CLEAN POP',
    tone: 'Crisp, balanced feel',
    desc: 'Fiberglass or aluminum delivers moderate give with clear note separation and controlled upper-mid bite.',
    thickness: 7,
  },
  {
    id: 'brass',
    label: 'Brass',
    flexPx: 1.5,
    tag: 'RIGID · BRIGHT CLACK',
    tone: 'Firm, snappy stop',
    desc: 'Dense brass resists flex completely, bouncing impact energy upward as bright upper harmonics and crisp clack.',
    thickness: 8.5,
  },
];

export function PlateMaterialDemo() {
  const [manualIdx, setManualIdx] = useState(0);
  const { autoState, autoIndex, kinematics, stopAuto, toggleAuto } = useDemoAutoPlay(3, 1960, 980);
  const idx = (autoState ? autoIndex : manualIdx) % PLATES.length;
  const active = PLATES[idx] || PLATES[0];
  const p = useDemoPalette();

  const { depth, impactPulse } = kinematics;
  const bend = depth * active.flexPx;
  const strokeColor = idx === 2 ? p.accent : idx === 1 ? p.neutralHigh : p.accentBright;

  return (
    <DemoShell
      title="Plate Stiffness & Flex"
      subtitle="See how gasket-mounted plate materials bend and shape resonance"
      autoState={autoState}
      onToggleAuto={toggleAuto}
      stageTagLeft={active.tag}
      stageTagRight={`FLEX ${(bend * 0.14).toFixed(1)}mm`}
      controls={
        <DemoSegmentGroup>
          {PLATES.map((plate, i) => (
            <DemoSegmentButton
              key={plate.id}
              active={idx === i}
              onClick={() => {
                stopAuto();
                setManualIdx(i);
                playDemoWithMods({ plateMaterial: plate.id });
              }}
            >
              {plate.label}
            </DemoSegmentButton>
          ))}
        </DemoSegmentGroup>
      }
      stageChildren={
        <svg viewBox="0 0 420 184" className="w-full h-full max-w-[460px]" aria-label="Plate material flex and acoustic resonance animation">
          <DemoSvgDefs idPrefix="plate" p={p} />

          {/* Acoustic waves radiating above keycap on impact */}
          <g fill="none" strokeLinecap="round" opacity={0.22 + impactPulse * 0.78}>
            <path d={`M166 ${32 - impactPulse * 4} Q210 ${14 - impactPulse * 10} 254 ${32 - impactPulse * 4}`} stroke={idx === 0 ? p.accent : strokeColor} strokeWidth="2.2" />
            {idx === 2 && (
              <path d={`M144 ${38 - impactPulse * 6} Q210 ${4 - impactPulse * 12} 276 ${38 - impactPulse * 6}`} stroke={p.accent} strokeWidth="1.4" opacity="0.7" />
            )}
          </g>

          {/* Left & Right chassis shelves + Poron gasket strips */}
          <rect x="20" y="108" width="34" height="32" rx="3" fill="url(#plate-housing-bot)" stroke={p.housingEdge} strokeWidth="1.2" />
          <rect x="366" y="108" width="34" height="32" rx="3" fill="url(#plate-housing-bot)" stroke={p.housingEdge} strokeWidth="1.2" />
          <rect x="26" y="100" width="24" height="8" rx="2" fill={p.accent} opacity="0.82" />
          <rect x="370" y="100" width="24" height="8" rx="2" fill={p.accent} opacity="0.82" />

          {/* Elastic deflection reference baseline */}
          <line x1="52" y1="104" x2="368" y2="104" stroke={p.neutralMid} strokeWidth="1" strokeDasharray="3 4" opacity="0.4" />

          {/* Bending plate beam */}
          <path
            d={`M28 104 Q210 ${104 + bend * 2.15} 392 104`}
            fill="none"
            stroke={idx === 2 ? 'url(#plate-brass)' : idx === 1 ? p.plateFill : p.accent}
            strokeWidth={active.thickness}
            strokeLinecap="round"
            opacity={idx === 0 ? 0.85 : 1}
          />
          {idx === 1 && (
            <path
              d={`M28 104 Q210 ${104 + bend * 2.15} 392 104`}
              fill="none"
              stroke="url(#plate-fr4-hatch)"
              strokeWidth={active.thickness}
              strokeLinecap="round"
            />
          )}

          {/* Switch riding the center of the flexing plate */}
          <g transform={`translate(0, ${bend * 1.07})`}>
            <path d="M168 82 L252 82 L248 102 L172 102 Z" fill="url(#plate-housing-bot)" stroke={p.housingEdge} strokeWidth="1.3" />
            <path d="M174 62 L246 62 L252 82 L168 82 Z" fill="url(#plate-housing-top)" stroke={p.housingEdge} strokeWidth="1.3" />
            <g transform={`translate(0, ${depth * 11})`}>
              <rect x="196" y="47" width="28" height="17" rx="2" fill="url(#plate-stem)" stroke={p.stemEdge} strokeWidth="1" />
              <path d="M176 26 L244 26 L251 48 L169 48 Z" fill="url(#plate-keycap)" stroke={impactPulse > 0.5 ? p.accent : p.housingEdge} strokeWidth="1.4" />
              <text x="210" y="41" textAnchor="middle" fill="#E5E7EB" fontSize="8" fontFamily="JetBrains Mono, monospace">
                {active.label.split(' ')[0]}
              </text>
            </g>
          </g>

          {/* Vertical flex measurement indicator */}
          <line x1="210" y1="104" x2="210" y2={104 + bend * 1.15} stroke={p.accent} strokeWidth="1.5" />
          {bend > 0.8 && <circle cx="210" cy={104 + bend * 1.15} r="2.8" fill={p.accent} />}

          {/* Footer labels */}
          <text x="38" y="156" textAnchor="middle" fill={p.textSubtle} fontSize="7.4" fontFamily="JetBrains Mono, monospace">GASKET</text>
          <text x="210" y="160" textAnchor="middle" fill={p.textMuted} fontSize="8.2" fontFamily="JetBrains Mono, monospace">
            {active.tone.toUpperCase()}
          </text>
          <text x="382" y="156" textAnchor="middle" fill={p.textSubtle} fontSize="7.4" fontFamily="JetBrains Mono, monospace">GASKET</text>
        </svg>
      }
      description={active.desc}
      metricBadge={`Material: ${active.label} · Deflection scale: ${active.flexPx}x relative give`}
      audioLabel="Hear Plate"
      onPlayAudio={() => playDemoWithMods({ plateMaterial: active.id })}
    />
  );
}
