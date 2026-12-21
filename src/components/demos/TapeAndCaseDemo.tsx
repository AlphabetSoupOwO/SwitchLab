import { useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

export function TapeAndCaseDemo() {
  const [manualTape, setManualTape] = useState(2);
  const [manualFoam, setManualFoam] = useState(85);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(3, 1900, 950);

  const tapeLayers = autoState ? (autoIndex === 0 ? 0 : autoIndex === 1 ? 2 : 3) : manualTape;
  const caseFoam = autoState ? (autoIndex === 0 ? 0 : 85) : manualFoam;
  const p = useDemoPalette();
  const ray = (phase * 1.35) % 1;

  return (
    <DemoShell
      title="Tempest Tape & Case Foam"
      subtitle="Control underside PCB reflections and hollow aluminum cavity ring"
      autoState={autoState}
      onToggleAuto={toggleAuto}
      stageTagLeft={
        caseFoam > 0
          ? tapeLayers > 0 ? `${tapeLayers}L TAPE + PORON FOAM` : 'PORON CASE FOAM ONLY'
          : tapeLayers > 0 ? `${tapeLayers}L TAPE · EMPTY CASE` : 'STOCK EMPTY CAVITY'
      }
      stageTagRight={caseFoam > 0 ? 'DAMPED' : 'HOLLOW ECHO'}
      controls={
        <DemoSegmentGroup>
          <DemoSegmentButton
            active={tapeLayers > 0}
            onClick={() => {
              stopAuto();
              const next = tapeLayers === 0 ? 3 : 0;
              setManualTape(next);
              playDemoWithMods({ tapeMod: next, caseFoam });
            }}
          >
            Tape: {tapeLayers}L
          </DemoSegmentButton>
          <DemoSegmentButton
            active={caseFoam > 0}
            onClick={() => {
              stopAuto();
              const next = caseFoam > 0 ? 0 : 85;
              setManualFoam(next);
              playDemoWithMods({ tapeMod: tapeLayers, caseFoam: next });
            }}
          >
            Foam: {caseFoam > 0 ? 'On' : 'Empty'}
          </DemoSegmentButton>
        </DemoSegmentGroup>
      }
      stageChildren={
        <svg viewBox="0 0 420 184" className="w-full h-full max-w-[460px]" aria-label="Tempest tape and case foam acoustic reflection cross-section">
          <DemoSvgDefs idPrefix="tapecase" p={p} />

          {/* Top PCB assembly */}
          <rect x="44" y="20" width="332" height="22" rx="3" fill="url(#tapecase-pcb)" stroke={p.housingEdge} strokeWidth="1.4" />
          <line x1="62" y1="31" x2="146" y2="31" stroke={p.pcbPad} strokeWidth="1.3" strokeOpacity="0.45" />
          <line x1="274" y1="31" x2="358" y2="31" stroke={p.pcbPad} strokeWidth="1.3" strokeOpacity="0.45" />
          <text x="210" y="34" textAnchor="middle" fill="#E2E8F0" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            PCB UNDERSIDE
          </text>

          {/* Tempest painter's tape layers stacked beneath PCB */}
          {Array.from({ length: tapeLayers }).map((_, i) => (
            <rect
              key={i}
              x="50"
              y={45 + i * 6.5}
              width="320"
              height="5"
              rx="1.5"
              fill={p.accent}
              opacity={0.94 - i * 0.16}
            />
          ))}
          {tapeLayers > 0 && (
            <text x="378" y={51 + (tapeLayers - 1) * 3} fill={p.accent} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
              {tapeLayers}L
            </text>
          )}

          {/* Warm low-mid upward reflection chevrons */}
          {tapeLayers > 0 && (
            <g stroke={p.accent} strokeWidth="1.9" fill="none" strokeLinecap="round" opacity={0.95 - ray * 0.55}>
              {[120, 210, 300].map((cx) => (
                <path
                  key={cx}
                  d={`M${cx - 14} ${74 + ray * 9} L${cx} ${65 + ray * 4} L${cx + 14} ${74 + ray * 9}`}
                />
              ))}
            </g>
          )}

          {/* Lower cavity: Poron foam absorption vs hollow metallic standing-wave bounce */}
          {caseFoam > 0 ? (
            <g>
              <rect x="44" y="96" width="332" height="32" rx="4" fill={p.accentSoft} stroke={p.accentStroke} strokeWidth="1.3" />
              <rect x="44" y="96" width="332" height="32" rx="4" fill="url(#tapecase-foam-cells)" />
              <text x="210" y="115" textAnchor="middle" fill={p.isDark ? p.accentBright : p.accentDeep} fontSize="8" fontFamily="JetBrains Mono, monospace">
                PORON CASE FOAM · TRAPS HOLLOW RESONANCE
              </text>
              {/* Soft damped energy particles fading inward */}
              <circle cx={96 + ray * 56} cy="112" r={4 - ray * 2.2} fill={p.accent} opacity={(1 - ray) * 0.75} />
              <circle cx={324 - ray * 56} cy="112" r={4 - ray * 2.2} fill={p.accent} opacity={(1 - ray) * 0.75} />
            </g>
          ) : (
            <g>
              <rect x="44" y="96" width="332" height="32" rx="4" fill="none" stroke={p.neutralMid} strokeWidth="1" strokeDasharray="3 4" opacity="0.45" />
              <path
                d="M72 99 L128 125 L184 99 L240 125 L296 99 L348 125"
                fill="none"
                stroke={p.neutralHigh}
                strokeWidth="1.9"
                strokeDasharray="6 4"
                strokeDashoffset={-ray * 40}
                opacity="0.78"
              />
            </g>
          )}

          {/* CNC aluminum bottom case tray */}
          <path d="M28 134 L392 134 L382 154 L38 154 Z" fill="url(#tapecase-housing-bot)" stroke={p.housingEdge} strokeWidth="1.4" />
          <text x="210" y="147" textAnchor="middle" fill={p.textSubtle} fontSize="8" fontFamily="JetBrains Mono, monospace">
            ALUMINUM BOTTOM CASE
          </text>
          {caseFoam === 0 && (
            <text x="210" y="170" textAnchor="middle" fill={p.textMuted} fontSize="8" fontFamily="JetBrains Mono, monospace">
              EMPTY AIR CAVITY · METALLIC CASE PING
            </text>
          )}
        </svg>
      }
      description="Masking tape across the underside reflects warm low-mids upward while porous case foam absorbs hollow metallic ringing inside the chassis."
      metricBadge={`Current stack: ${tapeLayers} tape layer${tapeLayers === 1 ? '' : 's'} · Case foam ${caseFoam > 0 ? 'installed' : 'removed'}`}
      audioLabel="Hear It"
      onPlayAudio={() => playDemoWithMods({ tapeMod: tapeLayers, caseFoam })}
    />
  );
}
