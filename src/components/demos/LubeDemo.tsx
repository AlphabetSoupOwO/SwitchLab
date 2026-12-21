import { useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { buildOscilloscopePath } from './demoPhysics';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

export function LubeDemo() {
  const [manualLubed, setManualLubed] = useState(true);
  const { autoState, autoIndex, phase, kinematics, stopAuto, toggleAuto } = useDemoAutoPlay(2, 2000, 1000);
  const lubed = autoState ? autoIndex === 1 : manualLubed;
  const p = useDemoPalette();

  const { depth, velocity } = kinematics;
  const moving = Math.abs(velocity) > 0.35;
  const oscPath = buildOscilloscopePath(172, 392, 90, phase * 1.4, lubed ? 0.04 : 0.85, lubed ? 18 : 22, 48);
  const baselineY = 90;

  return (
    <DemoShell
      title="Krytox 205g0 Lube"
      subtitle="Micro-view of plastic stem rail friction and acoustic noise floor"
      autoState={autoState}
      onToggleAuto={toggleAuto}
      stageTagLeft={lubed ? 'PTFE FILM · SILKY GLIDE' : 'DRY STOCK · 4–7 kHz SCRATCH'}
      stageTagRight={moving ? (velocity > 0 ? 'DOWNSTROKE' : 'UPSTROKE') : 'SETTLED'}
      controls={
        <DemoSegmentGroup>
          <DemoSegmentButton
            active={!lubed}
            onClick={() => {
              stopAuto();
              setManualLubed(false);
              playDemoWithMods({ lube205g0: 0 });
            }}
          >
            Dry Stock
          </DemoSegmentButton>
          <DemoSegmentButton
            active={lubed}
            onClick={() => {
              stopAuto();
              setManualLubed(true);
              playDemoWithMods({ lube205g0: 90 });
            }}
          >
            Lubed 205g0
          </DemoSegmentButton>
        </DemoSegmentGroup>
      }
      stageChildren={
        <svg viewBox="0 0 420 184" className="w-full h-full max-w-[460px]" aria-label="Krytox 205g0 stem rail lubrication cutaway and oscilloscope">
          <DemoSvgDefs idPrefix="lube" p={p} />

          {/* Housing rail guide block */}
          <rect x="28" y="24" width="28" height="132" rx="4" fill="url(#lube-housing-bot)" stroke={p.housingEdge} strokeWidth="1.4" />
          {/* Micro surface teeth on dry housing rail */}
          {!lubed && (
            <path
              d="M56 30 L60 36 L56 42 L60 48 L56 54 L60 60 L56 66 L60 72 L56 78 L60 84 L56 90 L60 96 L56 102 L60 108 L56 114 L60 120 L56 126 L60 132 L56 138 L60 144 L56 150"
              fill="none"
              stroke={p.neutralMid}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          )}

          {/* Smooth PTFE grease boundary layer */}
          {lubed && (
            <g>
              <rect x="55" y="28" width="9" height="124" rx="4" fill={p.accentSoft} stroke={p.accent} strokeWidth="1.3" />
              <line x1="59.5" y1="36" x2="59.5" y2="144" stroke={p.accentBright} strokeWidth="1.2" strokeOpacity="0.65" strokeLinecap="round" />
            </g>
          )}

          {/* Moving POM stem rail */}
          <g transform={`translate(${!lubed && moving ? Math.sin(phase * Math.PI * 24) * 1.3 : 0}, ${depth * 32})`}>
            <rect x="65" y="34" width="48" height="84" rx="5" fill="url(#lube-stem)" stroke={lubed ? p.accentStroke : p.stemEdge} strokeWidth="1.3" />
            <rect x="82" y="18" width="14" height="16" rx="2" fill="url(#lube-stem)" stroke={p.stemEdge} strokeWidth="1.1" />
            <text x="89" y="80" textAnchor="middle" fill={p.isDark ? '#1E293B' : '#334155'} fontSize="8" fontWeight="600" fontFamily="JetBrains Mono, monospace">
              STEM
            </text>
            {/* Friction sparks when unlubed and moving */}
            {!lubed && moving && (
              <g stroke={p.accent} strokeWidth="1.6" strokeLinecap="round">
                <line x1="63" y1="50" x2="52" y2="44" />
                <line x1="63" y1="74" x2="50" y2="74" />
                <line x1="63" y1="98" x2="52" y2="104" />
              </g>
            )}
          </g>

          {/* Rail label */}
          <text x="70" y="171" textAnchor="middle" fill={p.textSubtle} fontSize="7.8" fontFamily="JetBrains Mono, monospace">
            {lubed ? 'PTFE BOUNDARY FILM' : 'RAW NYLON CONTACT'}
          </text>

          {/* Right side live oscilloscope panel */}
          <rect x="150" y="24" width="252" height="132" rx="8" fill={p.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(15,23,42,0.04)'} stroke={p.housingEdge} strokeWidth="1.2" />
          <line x1="168" y1={baselineY} x2="394" y2={baselineY} stroke={p.housingEdge} strokeWidth="1" strokeDasharray="3 3" />
          <line x1="168" y1="54" x2="394" y2="54" stroke={p.housingEdge} strokeWidth="0.8" opacity="0.5" />
          <line x1="168" y1="126" x2="394" y2="126" stroke={p.housingEdge} strokeWidth="0.8" opacity="0.5" />

          <text x="168" y="42" fill={lubed ? p.accent : p.neutralHigh} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {lubed ? 'SMOOTH LOW-FRICTION TRACE' : 'JAGGED SCRATCH & SPRING PING'}
          </text>

          {/* Faint ghost reference line */}
          <path
            d={buildOscilloscopePath(172, 392, baselineY, phase * 1.4, lubed ? 0.85 : 0.04, 16, 42)}
            fill="none"
            stroke={p.neutralMid}
            strokeWidth="1"
            strokeDasharray="2 3"
            opacity="0.32"
          />

          {/* Active oscilloscope waveform */}
          <path
            d={oscPath}
            fill="none"
            stroke={lubed ? p.accent : p.neutralHigh}
            strokeWidth={lubed ? '2.5' : '1.9'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <text x="168" y="144" fill={p.textSubtle} fontSize="7.6" fontFamily="JetBrains Mono, monospace">
            {lubed ? 'HIGH-FREQ FRICTION DAMPED (-6 dB)' : 'MICRO-ROUGHNESS PEAKS AT 4–7 kHz'}
          </text>
        </svg>
      }
      description={
        lubed
          ? 'A brush-thin layer of Krytox 205g0 coats the slider rails and spring coils, muting sandy plastic friction and metallic ring.'
          : 'Dry molded nylon and POM rub directly along microscopic seams, creating audible scratch and light spring ping.'
      }
      metricBadge={lubed ? 'Acoustic effect: -6 dB rail scratch · Deeper, creamier glide' : 'Baseline: Audible 4–7 kHz plastic scrape during travel'}
      audioLabel="Hear It"
      onPlayAudio={() => playDemoWithMods({ lube205g0: lubed ? 90 : 0 })}
    />
  );
}
