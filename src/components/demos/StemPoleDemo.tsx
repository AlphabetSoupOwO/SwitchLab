import { useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

const STEMS = [
  {
    id: 'cherry-mx-black-hyperglide',
    name: 'Standard',
    poleLen: 18,
    pads: false,
    travelMm: 4.0,
    maxDropPx: 26,
    tag: 'STANDARD 4.0mm · RAIL STOP',
    desc: 'Stem side rails strike the housing floor evenly for full, classic 4.0mm travel and a broad balanced tone.',
  },
  {
    id: 'gateron-oil-king',
    name: 'Long-Pole',
    poleLen: 30,
    pads: false,
    travelMm: 3.4,
    maxDropPx: 18,
    tag: 'LONG-POLE 3.4mm · POLE SNAP',
    desc: 'Extended center pole reaches the tube floor early, concentrating all impact force into a loud, punchy clack.',
  },
  {
    id: 'gazzew-boba-u4-silent',
    name: 'Silent',
    poleLen: 18,
    pads: true,
    travelMm: 3.7,
    maxDropPx: 22,
    tag: 'SILICONE PADS · WHISPER STOP',
    desc: 'Soft rubber bumpers molded onto both stem rails cushion downstroke and upstroke for quiet office typing.',
  },
];

export function StemPoleDemo() {
  const [manualIdx, setManualIdx] = useState(1);
  const { autoState, autoIndex, kinematics, stopAuto, toggleAuto } = useDemoAutoPlay(3, 1900, 950);
  const idx = (autoState ? autoIndex : manualIdx) % STEMS.length;
  const active = STEMS[idx] || STEMS[0];
  const p = useDemoPalette();

  const { depth, impactPulse } = kinematics;
  const dy = depth * active.maxDropPx;
  const currentMm = depth * active.travelMm;
  const padSquish = active.pads ? impactPulse * 2.5 : 0;

  return (
    <DemoShell
      title="Stem Pole & Silent Bumpers"
      subtitle="Compare rail bottom-out, extended center-pole impact, and dampened rails"
      autoState={autoState}
      onToggleAuto={toggleAuto}
      stageTagLeft={active.tag}
      stageTagRight={`${currentMm.toFixed(1)} / ${active.travelMm.toFixed(1)} mm`}
      controls={
        <DemoSegmentGroup>
          {STEMS.map((stem, i) => (
            <DemoSegmentButton
              key={stem.id}
              active={idx === i}
              onClick={() => {
                stopAuto();
                setManualIdx(i);
                playDemoWithMods({}, stem.id);
              }}
            >
              {stem.name}
            </DemoSegmentButton>
          ))}
        </DemoSegmentGroup>
      }
      stageChildren={
        <svg viewBox="0 0 420 186" className="w-full h-full max-w-[460px]" aria-label="Stem pole length and silent dampener travel comparison">
          <DemoSvgDefs idPrefix="stempole" p={p} />

          {/* Left side calibrated travel ruler */}
          <g transform="translate(52, 46)">
            <line x1="18" y1="0" x2="18" y2="96" stroke={p.housingEdge} strokeWidth="1.2" />
            {[
              { y: 0, label: '0.0mm' },
              { y: 48, label: '2.0mm' },
              { y: 82, label: '3.4mm' },
              { y: 96, label: '4.0mm' },
            ].map((tick) => (
              <g key={tick.label}>
                <line x1="12" y1={tick.y} x2="22" y2={tick.y} stroke={p.textSubtle} strokeWidth="1" />
                <text x="8" y={tick.y + 3} textAnchor="end" fill={p.textSubtle} fontSize="7.4" fontFamily="JetBrains Mono, monospace">
                  {tick.label}
                </text>
              </g>
            ))}
            {/* Active travel depth indicator bar */}
            <rect x="20" y="0" width="4" height={Math.min(96, (currentMm / 4.0) * 96)} rx="2" fill={p.accent} />
          </g>

          {/* Bottom housing cutaway cavity */}
          <path d="M124 88 L296 88 L284 156 L136 156 Z" fill="url(#stempole-housing-bot)" stroke={p.housingEdge} strokeWidth="1.5" />
          {/* Inner side-rail ledges */}
          <rect x="148" y="128" width="22" height="24" rx="2" fill={p.caseFill} opacity="0.7" />
          <rect x="250" y="128" width="22" height="24" rx="2" fill={p.caseFill} opacity="0.7" />
          {/* Central pole socket tube */}
          <rect x="192" y="128" width="36" height="26" rx="2.5" fill={p.caseFill} stroke={p.housingEdge} strokeWidth="1.1" />
          <rect x="199" y="136" width="22" height="16" rx="1.5" fill={p.pcbFill} />

          {/* Moving stem body + center pole */}
          <g transform={`translate(0, ${dy})`}>
            <rect x="172" y="46" width="76" height="44" rx="4" fill={idx === 1 ? 'url(#stempole-accent-v)' : 'url(#stempole-stem)'} stroke={idx === 1 ? p.accentDeep : p.stemEdge} strokeWidth="1.3" />
            {/* Side guide rails */}
            <rect x="160" y="62" width="12" height="36" rx="2" fill={idx === 1 ? p.accent : p.stemFill} stroke={p.stemEdge} strokeWidth="1" />
            <rect x="248" y="62" width="12" height="36" rx="2" fill={idx === 1 ? p.accent : p.stemFill} stroke={p.stemEdge} strokeWidth="1" />
            {/* Center pole */}
            <rect
              x="202"
              y="90"
              width="16"
              height={active.poleLen}
              rx="2.5"
              fill={idx === 1 ? p.accent : p.stemFill}
              stroke={idx === 1 ? p.accentDeep : p.stemEdge}
              strokeWidth="1.1"
            />
            {/* Cross mount cap hint */}
            <rect x="200" y="28" width="20" height="18" rx="2" fill={idx === 1 ? p.accent : p.stemFill} stroke={p.stemEdge} strokeWidth="1" />
            {/* Soft silicone bumper pads for silent switch */}
            {active.pads && (
              <>
                <rect
                  x={156 - padSquish * 0.4}
                  y={64 + padSquish}
                  width={7 + padSquish * 0.8}
                  height={36 - padSquish}
                  rx="2.5"
                  fill={p.accent}
                  stroke={p.accentBright}
                  strokeWidth="1"
                />
                <rect
                  x={257 - padSquish * 0.4}
                  y={64 + padSquish}
                  width={7 + padSquish * 0.8}
                  height={36 - padSquish}
                  rx="2.5"
                  fill={p.accent}
                  stroke={p.accentBright}
                  strokeWidth="1"
                />
              </>
            )}
          </g>

          {/* Impact shockwave ring synced to bottom-out contact */}
          {impactPulse > 0.12 && (
            <g opacity={impactPulse}>
              {idx === 1 ? (
                <>
                  <ellipse cx="210" cy="144" rx={14 + impactPulse * 12} ry={5 + impactPulse * 2} fill="none" stroke={p.accentBright} strokeWidth="2.4" />
                  <ellipse cx="210" cy="144" rx={26 + impactPulse * 20} ry={8 + impactPulse * 4} fill="none" stroke={p.accent} strokeWidth="1.2" opacity="0.65" />
                </>
              ) : active.pads ? (
                <>
                  <ellipse cx="166" cy="128" rx="14" ry="4" fill="none" stroke={p.accent} strokeWidth="1.3" strokeDasharray="3 3" opacity="0.65" />
                  <ellipse cx="254" cy="128" rx="14" ry="4" fill="none" stroke={p.accent} strokeWidth="1.3" strokeDasharray="3 3" opacity="0.65" />
                </>
              ) : (
                <ellipse cx="210" cy="128" rx={42 + impactPulse * 18} ry="6" fill="none" stroke={p.accent} strokeWidth="2" />
              )}
            </g>
          )}

          {/* Right side callout */}
          <g transform="translate(314, 96)">
            <line x1="-18" y1="36" x2="0" y2="36" stroke={p.accentStroke} strokeWidth="1" strokeDasharray="2 2" />
            <text x="6" y="33" fill={p.accent} fontSize="7.8" fontFamily="JetBrains Mono, monospace">
              {idx === 1 ? 'POLE HITS' : active.pads ? 'PADS SQUISH' : 'RAILS HIT'}
            </text>
            <text x="6" y="44" fill={p.textSubtle} fontSize="7.2" fontFamily="JetBrains Mono, monospace">
              {idx === 1 ? 'TUBE FLOOR' : active.pads ? 'BOTH STOPS' : 'HOUSING FLOOR'}
            </text>
          </g>

          <text x="210" y="174" textAnchor="middle" fill={p.textMuted} fontSize="8" fontFamily="JetBrains Mono, monospace">
            {idx === 1 ? 'CONCENTRATED CLACK · SHORTENED TRAVEL' : active.pads ? 'ABSORBED ENERGY · MUTED ACOUSTICS' : 'DISTRIBUTED IMPACT · CLASSIC 4.0mm'}
          </text>
        </svg>
      }
      description={active.desc}
      metricBadge={`Bottom-out type: ${idx === 1 ? 'Center pole' : active.pads ? 'Silicone dampened' : 'Side rail'} · Travel: ${active.travelMm.toFixed(1)}mm`}
      audioLabel={`Hear ${active.name}`}
      onPlayAudio={() => playDemoWithMods({}, active.id)}
    />
  );
}
