import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { playDemoWithMods } from './demoAudio';
import { getStrokeDepth, useDemoAutoPlay } from './useDemoAutoPlay';

const STEMS = [
  { id: 'cherry-mx-black-hyperglide', name: 'Standard Pole', poleLen: 14, pads: false, travel: '4.0mm', tag: 'STANDARD 4.0mm · RAIL BOTTOM-OUT', desc: 'Stem side rails strike the housing floor evenly for balanced, classic travel and tone.' },
  { id: 'gateron-oil-king', name: 'Long-Pole', poleLen: 23, pads: false, travel: '3.4mm', tag: 'LONG-POLE 3.4mm · FOCUSED SNAP', desc: 'Extended center pole hits the bottom floor early—concentrating energy into a punchy, poppy clack.' },
  { id: 'gazzew-boba-u4-silent', name: 'Silent Dampened', poleLen: 14, pads: true, travel: '3.7mm', tag: 'SILICONE PADS · WHISPER STOP', desc: 'Integrated silicone bumpers cushion both downstroke and upstroke for quiet office acoustics.' },
];

export function StemPoleDemo() {
  const [manualIdx, setManualIdx] = useState(1);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(3, 2700, 1550);
  const idx = (autoState ? autoIndex : manualIdx) % STEMS.length;
  const active = STEMS[idx] || STEMS[0];
  const isDark = useIsDarkTheme();

  const amber = isDark ? '#F59E0B' : '#B45309';
  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const indigo = isDark ? '#A5B4FC' : '#4338CA';
  const accent = idx === 0 ? amber : idx === 1 ? cyan : indigo;
  const depth = getStrokeDepth(phase);
  const maxTravel = idx === 1 ? 15 : 22;
  const dy = depth * maxTravel;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">Stem Pole &amp; Silicone Dampeners</span>
          <button
            type="button"
            onClick={toggleAuto}
            className={`px-2 py-0.5 text-[11px] font-medium rounded border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              autoState ? 'border-indigo-accent/40 bg-indigo-soft text-indigo-accent' : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            {autoState ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {autoState ? 'Auto-Demo' : 'Play Loop'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded bg-canvas border border-line max-w-full">
          {STEMS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                stopAuto();
                setManualIdx(i);
                playDemoWithMods({}, s.id);
              }}
              className={`px-2 py-1 text-xs rounded transition-colors whitespace-nowrap ${idx === i ? 'bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'}`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3">
        <svg viewBox="0 0 320 138" className="w-full h-34">
          <text x="160" y="17" textAnchor="middle" fill={accent} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {active.tag}
          </text>
          {/* Bottom housing cavity */}
          <path d="M96 68 L224 68 L216 118 L104 118 Z" fill={isDark ? '#1E293B' : '#334155'} stroke="var(--studio-border-strong)" />
          <rect x="148" y="100" width="24" height="16" rx="2" fill={isDark ? '#0F172A' : '#1E293B'} />
          {/* Moving stem */}
          <g transform={`translate(0, ${dy})`}>
            <rect x="134" y="38" width="52" height="36" rx="3" fill={accent} />
            <rect x="155" y="74" width="10" height={active.poleLen} rx="2" fill={accent} />
            {active.pads && (
              <>
                <rect x="131" y="44" width="4" height="24" rx="1.5" fill={cyan} />
                <rect x="185" y="44" width="4" height="24" rx="1.5" fill={cyan} />
              </>
            )}
          </g>
          {/* Impact pulse */}
          {depth > 0.8 && (
            <ellipse
              cx="160"
              cy={idx === 1 ? 112 : 98}
              rx={idx === 1 ? 14 : 26}
              ry="4"
              fill="none"
              stroke={active.pads ? cyan : accent}
              strokeWidth={active.pads ? '1.2' : '2.2'}
              strokeDasharray={active.pads ? '2 2' : undefined}
            />
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted min-w-0">
        <span className="w-full sm:w-auto sm:flex-1 min-w-0">{active.desc}</span>
        <button type="button" onClick={() => playDemoWithMods({}, active.id)} className="px-3 py-1.5 rounded bg-panel border border-line-strong text-amber-accent hover:border-amber-accent flex items-center gap-1.5 shrink-0 font-medium whitespace-nowrap">
          <Volume2 className="w-3.5 h-3.5" /> Hear {active.name}
        </button>
      </div>
    </div>
  );
}
