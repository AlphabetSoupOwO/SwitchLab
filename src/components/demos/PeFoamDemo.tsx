import { useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

export function PeFoamDemo() {
  const [manualEnabled, setManualEnabled] = useState(true);
  const { autoState, autoIndex, kinematics, stopAuto, toggleAuto } = useDemoAutoPlay(2, 1900, 950);
  const enabled = autoState ? autoIndex === 1 : manualEnabled;
  const p = useDemoPalette();

  const { depth, impactPulse } = kinematics;
  const compression = enabled ? depth * 4.5 : 0;
  const switchBaseY = enabled ? 86 + compression * 0.5 : 104;
  const waveOpacity = Math.max(0.18, impactPulse * 0.96);
  const peakDb = enabled ? 24 + impactPulse * 38 : 10 + impactPulse * 10;

  return (
    <DemoShell
      title="PE Foam Sheet"
      subtitle="0.5mm closed-cell polyethylene foam laid between switches and PCB"
      autoState={autoState}
      onToggleAuto={toggleAuto}
      stageTagLeft={enabled ? 'PE FOAM ON · +7 dB @ 2.3 kHz' : 'RAW PCB · FLAT MID-RANGE'}
      stageTagRight={`TRAVEL ${(depth * 4).toFixed(1)}mm`}
      controls={
        <DemoSegmentGroup>
          <DemoSegmentButton
            active={!enabled}
            onClick={() => {
              stopAuto();
              setManualEnabled(false);
              playDemoWithMods({ peFoam: 0 });
            }}
          >
            No Foam
          </DemoSegmentButton>
          <DemoSegmentButton
            active={enabled}
            onClick={() => {
              stopAuto();
              setManualEnabled(true);
              playDemoWithMods({ peFoam: 95 });
            }}
          >
            PE Foam On
          </DemoSegmentButton>
        </DemoSegmentGroup>
      }
      stageChildren={
        <svg viewBox="0 0 468 192" className="w-full h-full max-w-[540px]" aria-label="PE Foam acoustic compression cross-section animation">
          <DemoSvgDefs idPrefix="pefoam" p={p} />

          {/* Expanding acoustic rings strictly outside housing */}
          {enabled ? (
            <g fill="none" strokeLinecap="round" opacity={waveOpacity}>
              <path d={`M128 ${84 - impactPulse * 4} Q${102 - impactPulse * 10} 60 ${122 - impactPulse * 6} ${34 - impactPulse * 4}`} stroke={p.accent} strokeWidth="2.4" />
              <path d={`M110 ${92 - impactPulse * 2} Q${76 - impactPulse * 14} 60 ${102 - impactPulse * 10} ${24 - impactPulse * 6}`} stroke={p.accent} strokeWidth="1.5" opacity="0.65" />
              <path d={`M256 ${84 - impactPulse * 4} Q${282 + impactPulse * 10} 60 ${262 + impactPulse * 6} ${34 - impactPulse * 4}`} stroke={p.accent} strokeWidth="2.4" />
              <path d={`M274 ${92 - impactPulse * 2} Q${308 + impactPulse * 14} 60 ${282 + impactPulse * 10} ${24 - impactPulse * 6}`} stroke={p.accent} strokeWidth="1.5" opacity="0.65" />
            </g>
          ) : (
            <g fill="none" stroke={p.neutralMid} strokeWidth="1.4" strokeDasharray="3 4" opacity={0.32 + impactPulse * 0.5}>
              <path d="M128 96 L96 86" />
              <path d="M256 96 L288 86" />
              <path d="M132 82 L108 64" />
              <path d="M252 82 L276 64" />
            </g>
          )}

          {/* Switch impact glow on foam/PCB seam */}
          {impactPulse > 0.14 && (
            <ellipse
              cx="192"
              cy={enabled ? 116 + compression : 134}
              rx={30 + impactPulse * 36}
              ry={6 + impactPulse * 5}
              fill="url(#pefoam-impact-glow)"
              opacity={enabled ? impactPulse : impactPulse * 0.4}
            />
          )}

          {/* 0.5mm PE Foam layer drawn BEHIND pins with labels cleanly in left & right wings (zero pin/text overlap!) */}
          {enabled && (
            <g>
              <rect
                x="26"
                y={114 + compression * 0.75}
                width="332"
                height={20 - compression * 0.75}
                rx="3"
                fill={p.accentSoft}
                stroke={p.accent}
                strokeWidth="1.3"
              />
              <rect x="26" y={114 + compression * 0.75} width="332" height={20 - compression * 0.75} rx="3" fill="url(#pefoam-foam-cells)" />
              <text x="84" y={127 + compression * 0.35} textAnchor="middle" fill={p.isDark ? p.accentBright : p.accentDeep} fontSize="8" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                0.5mm PE FOAM
              </text>
              <text x="300" y={127 + compression * 0.35} textAnchor="middle" fill={p.isDark ? p.accentBright : p.accentDeep} fontSize="8" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                +2.3 kHz POP
              </text>
            </g>
          )}

          {/* Metal switch pins stopping cleanly at top of PCB pads */}
          <rect x="166" y={switchBaseY + 26} width="4.5" height={Math.max(4, 138 - (switchBaseY + 26))} rx="1" fill={p.pcbPad} opacity="0.9" />
          <rect x="214" y={switchBaseY + 26} width="4.5" height={Math.max(4, 138 - (switchBaseY + 26))} rx="1" fill={p.pcbPad} opacity="0.9" />

          {/* Bottom + Top chamfered MX housing */}
          <path d={`M142 ${switchBaseY + 2} L242 ${switchBaseY + 2} L236 ${switchBaseY + 28} L148 ${switchBaseY + 28} Z`} fill="url(#pefoam-housing-bot)" stroke={p.housingEdge} strokeWidth="1.4" />
          <path d={`M150 ${switchBaseY - 22} L234 ${switchBaseY - 22} L242 ${switchBaseY + 2} L142 ${switchBaseY + 2} Z`} fill="url(#pefoam-housing-top)" stroke={enabled ? p.accentStroke : p.housingEdge} strokeWidth="1.4" />

          {/* Moving stem + beveled keycap */}
          <g transform={`translate(0, ${depth * 14})`}>
            <rect x="178" y={switchBaseY - 38} width="28" height="24" rx="2.5" fill="url(#pefoam-stem)" stroke={p.stemEdge} strokeWidth="1.1" />
            <path d={`M152 ${switchBaseY - 62} L232 ${switchBaseY - 62} L240 ${switchBaseY - 36} L144 ${switchBaseY - 36} Z`} fill="url(#pefoam-keycap)" stroke={enabled && impactPulse > 0.35 ? p.accent : p.housingEdge} strokeWidth="1.5" />
            <line x1="156" y1={switchBaseY - 59} x2="228" y2={switchBaseY - 59} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeLinecap="round" />
            <text x="192" y={switchBaseY - 45} textAnchor="middle" fill="#E5E7EB" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              {enabled ? 'POP' : 'RAW'}
            </text>
          </g>

          {/* Hotswap PCB board — pads centered directly under pins, labels strictly in clear left/right zones */}
          <rect x="20" y="138" width="344" height="24" rx="3" fill="url(#pefoam-pcb)" stroke={p.housingEdge} strokeWidth="1.3" />
          <line x1="36" y1="150" x2="146" y2="150" stroke={p.pcbPad} strokeWidth="1.2" strokeOpacity="0.28" />
          <line x1="238" y1="150" x2="348" y2="150" stroke={p.pcbPad} strokeWidth="1.2" strokeOpacity="0.28" />
          <circle cx="168.2" cy="150" r="4" fill={p.pcbPad} opacity="0.88" />
          <circle cx="216.2" cy="150" r="4" fill={p.pcbPad} opacity="0.88" />
          <text x="84" y="153" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontFamily="JetBrains Mono, monospace">
            HOTSWAP PCB
          </text>
          <text x="300" y="153" textAnchor="middle" fill="#CBD5E1" fontSize="7.6" fontFamily="JetBrains Mono, monospace">
            FR4 · 1.6mm
          </text>
          <text x="192" y="176" textAnchor="middle" fill={p.textSubtle} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            {enabled ? 'FOAM CUSHIONS SWITCH PINS & SHAPES BOUNCY IMPACT' : 'PINS SEAT DIRECTLY ON BARE FIBERGLASS PCB'}
          </text>

          {/* Live 2.3 kHz EQ meter panel on right */}
          <g transform="translate(376, 30)">
            <rect x="0" y="0" width="80" height="132" rx="6" fill={p.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.05)'} stroke={p.housingEdge} strokeWidth="1" />
            <text x="40" y="15" textAnchor="middle" fill={p.textMuted} fontSize="7.4" fontFamily="JetBrains Mono, monospace">EQ BAND</text>
            {[
              { x: 10, h: 18 + impactPulse * 14, label: '0.3k', accent: false },
              { x: 33, h: peakDb, label: '2.3k', accent: enabled },
              { x: 56, h: enabled ? 14 + impactPulse * 8 : 20 + impactPulse * 12, label: '6k', accent: false },
            ].map((bar) => (
              <g key={bar.label}>
                <rect x={bar.x} y={32} width="14" height="72" rx="2" fill={p.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'} />
                <rect
                  x={bar.x}
                  y={104 - bar.h}
                  width="14"
                  height={bar.h}
                  rx="2"
                  fill={bar.accent ? p.accent : p.neutralMid}
                  opacity={bar.accent ? 0.95 : 0.6}
                />
                <text x={bar.x + 7} y="119" textAnchor="middle" fill={bar.accent ? p.accent : p.textSubtle} fontSize="6.9" fontFamily="JetBrains Mono, monospace">
                  {bar.label}
                </text>
              </g>
            ))}
          </g>
        </svg>
      }
      description={
        enabled
          ? 'The thin closed-cell foam cushions switch pins against the PCB, emphasizing a rounded, marbly 2.3 kHz pop on every bottom-out.'
          : 'Without PE foam, vibrations transfer straight into the rigid fiberglass PCB for a drier, flatter mid-range transient.'
      }
      metricBadge={enabled ? 'Peak lift: +7 dB around 2.3 kHz · Rounded marble character' : 'Baseline: Unfiltered PCB transient · Flat 2.3 kHz band'}
      audioLabel="Hear It"
      onPlayAudio={() => playDemoWithMods({ peFoam: enabled ? 95 : 0 })}
    />
  );
}
