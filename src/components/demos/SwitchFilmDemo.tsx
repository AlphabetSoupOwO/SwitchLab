import { useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

export function SwitchFilmDemo() {
  const [manualFilmed, setManualFilmed] = useState(true);
  const { autoState, autoIndex, phase, kinematics, stopAuto, toggleAuto } = useDemoAutoPlay(2, 1800, 900);
  const filmed = autoState ? autoIndex === 1 : manualFilmed;
  const p = useDemoPalette();

  const { depth, topOutPulse } = kinematics;
  const rattle = !filmed && (depth > 0.1 || topOutPulse > 0.1) ? Math.sin(phase * Math.PI * 26) * 3.8 : 0;

  return (
    <DemoShell
      title="Switch Films"
      subtitle="0.15mm Poron/PC gasket placed between top and bottom housings"
      autoState={autoState}
      onToggleAuto={toggleAuto}
      stageTagLeft={filmed ? '0.15mm FILM · SEALED SEAM' : 'UNFILMED · HOUSING CHATTER'}
      stageTagRight={filmed ? 'WOBBLE: ZERO' : 'WOBBLE: ACTIVE'}
      controls={
        <DemoSegmentGroup>
          <DemoSegmentButton
            active={!filmed}
            onClick={() => {
              stopAuto();
              setManualFilmed(false);
              playDemoWithMods({ switchFilm: false });
            }}
          >
            Unfilmed
          </DemoSegmentButton>
          <DemoSegmentButton
            active={filmed}
            onClick={() => {
              stopAuto();
              setManualFilmed(true);
              playDemoWithMods({ switchFilm: true });
            }}
          >
            Filmed (0.15mm)
          </DemoSegmentButton>
        </DemoSegmentGroup>
      }
      stageChildren={
        <svg viewBox="0 0 420 184" className="w-full h-full max-w-[460px]" aria-label="Switch film housing tolerance seam animation">
          <DemoSvgDefs idPrefix="film" p={p} />

          {/* Bottom housing fixed in place */}
          <path d="M118 106 L302 106 L288 152 L132 152 Z" fill="url(#film-housing-bot)" stroke={p.housingEdge} strokeWidth="1.5" />
          {/* Snap-latch prongs */}
          <rect x="112" y="106" width="8" height="20" rx="1.5" fill={p.neutralMid} />
          <rect x="300" y="106" width="8" height="20" rx="1.5" fill={p.neutralMid} />
          <text x="210" y="133" textAnchor="middle" fill={p.textSubtle} fontSize="8" fontFamily="JetBrains Mono, monospace">
            BOTTOM HOUSING
          </text>

          {/* 0.15mm film gasket sealing the housing tolerance gap */}
          {filmed ? (
            <g>
              <rect x="110" y="99" width="200" height="7" rx="2" fill={p.accent} opacity="0.92" />
              <line x1="118" y1="101.5" x2="302" y2="101.5" stroke={p.accentBright} strokeWidth="1" opacity="0.6" />
              <line x1="316" y1="102.5" x2="346" y2="102.5" stroke={p.accent} strokeWidth="1" strokeDasharray="2 2" />
              <text x="352" y="105" fill={p.accent} fontSize="7.5" fontFamily="JetBrains Mono, monospace">0.15mm</text>
            </g>
          ) : (
            <g>
              {/* Open visible tolerance gap */}
              <rect x="118" y="99" width="184" height="7" rx="1" fill="none" stroke={p.neutralMid} strokeWidth="1" strokeDasharray="4 3" opacity="0.65" />
              <text x="352" y="105" fill={p.textMuted} fontSize="7.5" fontFamily="JetBrains Mono, monospace">GAP</text>
            </g>
          )}

          {/* Top housing + moving stem (wobbles when unfilmed) */}
          <g transform={`translate(${rattle}, ${filmed ? 0 : -4})`}>
            <path d="M142 52 L278 52 L302 98 L118 98 Z" fill="url(#film-housing-top)" stroke={filmed ? p.accent : p.neutralHigh} strokeWidth="1.6" />
            <rect x="188" y={28 + depth * 12} width="44" height="26" rx="3" fill="url(#film-stem)" stroke={p.stemEdge} strokeWidth="1.2" />
            <text x="210" y="80" textAnchor="middle" fill={p.isDark ? '#E5E7EB' : p.textMain} fontSize="8" fontFamily="JetBrains Mono, monospace">
              TOP HOUSING
            </text>
          </g>

          {/* Lateral chatter vibration waves when unfilmed */}
          {!filmed && (
            <g stroke={p.neutralHigh} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity={0.45 + Math.abs(rattle) * 0.14}>
              <path d="M104 92 L84 86 M104 100 L80 100 M104 108 L84 114" />
              <path d="M316 92 L336 86 M316 100 L340 100 M316 108 L336 114" />
            </g>
          )}

          {/* Sealed top-out indicator pulse when filmed */}
          {filmed && topOutPulse > 0.15 && (
            <line x1="146" y1="52" x2="274" y2="52" stroke={p.accentBright} strokeWidth={2 + topOutPulse * 2} opacity={topOutPulse} strokeLinecap="round" />
          )}

          <text x="210" y="170" textAnchor="middle" fill={filmed ? p.accent : p.textMuted} fontSize="8" fontFamily="JetBrains Mono, monospace">
            {filmed ? 'TIGHT COMPRESSION · DEEPER TOP-OUT' : 'TOLERANCE PLAY · SIDEWAYS RATTLE'}
          </text>
        </svg>
      }
      description={
        filmed
          ? 'Compressing a 0.15mm Poron or polycarbonate gasket between the housings locks out lateral play for a fuller, cleaner return sound.'
          : 'When loose housing latches leave a hairline gap, the top shell chatters sideways on rapid keystrokes and sounds thin.'
      }
      metricBadge={filmed ? 'Tolerance: Sealed seam · Deeper, lower-pitched top-out' : 'Tolerance: Loose top shell · Thin plastic chatter'}
      audioLabel="Hear It"
      onPlayAudio={() => playDemoWithMods({ switchFilm: filmed })}
    />
  );
}
