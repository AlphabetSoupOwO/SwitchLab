import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { playDemoWithMods } from './demoAudio';
import { getStrokeDepth, useDemoAutoPlay } from './useDemoAutoPlay';

export function PeFoamDemo() {
  const [manualEnabled, setManualEnabled] = useState(true);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(2, 2600, 1550);
  const enabled = autoState ? autoIndex === 1 : manualEnabled;
  const isDark = useIsDarkTheme();

  const amber = isDark ? '#F59E0B' : '#B45309';
  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const depth = getStrokeDepth(phase);
  const impactGlow = depth > 0.85 ? 1 : 0.25;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">PE Foam Sheet (Marbly Pop)</span>
          <button
            type="button"
            onClick={toggleAuto}
            className={`px-2 py-0.5 text-[11px] font-medium rounded border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              autoState
                ? 'border-indigo-accent/40 bg-indigo-soft text-indigo-accent'
                : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            {autoState ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {autoState ? 'Auto-Demo' : 'Play Loop'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded bg-canvas border border-line max-w-full">
          <button
            type="button"
            onClick={() => {
              stopAuto();
              setManualEnabled(false);
              playDemoWithMods({ peFoam: 0 });
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${!enabled ? 'bg-panel text-ink font-semibold' : 'text-muted hover:text-ink'}`}
          >
            No Foam
          </button>
          <button
            type="button"
            onClick={() => {
              stopAuto();
              setManualEnabled(true);
              playDemoWithMods({ peFoam: 95 });
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${enabled ? 'bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'}`}
          >
            PE Foam On
          </button>
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3">
        <svg viewBox="0 0 320 150" className="w-full h-36">
          <text x="16" y="16" fill={enabled ? amber : 'var(--studio-muted)'} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {enabled ? 'PE FOAM: +7 dB @ 2.3 kHz MARBLY POP' : 'RAW PCB: FLATTER MID-RANGE IMPACT'}
          </text>

          {/* Animated acoustic wave rings strictly in open middle zone */}
          {enabled ? (
            <g stroke={amber} fill="none" strokeWidth="2" opacity={impactGlow}>
              <path d="M96 82 Q78 64 92 42" className="demo-wave-pulse" />
              <path d="M80 86 Q56 60 76 32" opacity="0.65" />
              <path d="M224 82 Q242 64 228 42" className="demo-wave-pulse" />
              <path d="M240 86 Q264 60 244 32" opacity="0.65" />
              <circle cx="160" cy="92" r={6 + depth * 10} stroke={cyan} strokeWidth="1.4" opacity={depth > 0.7 ? 0.85 : 0} />
            </g>
          ) : (
            <g stroke={isDark ? '#64748B' : '#94A3B8'} fill="none" strokeWidth="1.5" strokeDasharray="3 3" opacity={impactGlow}>
              <path d="M102 88 L72 78" />
              <path d="M218 88 L248 78" />
            </g>
          )}

          {/* Animated key housing + moving stem (single transform) */}
          <rect x="115" y={enabled ? 58 : 66} width="90" height="28" rx="3" fill={isDark ? '#27272A' : '#475569'} stroke="var(--studio-border-strong)" />
          <g transform={`translate(0, ${depth * 11})`}>
            <rect x="148" y={enabled ? 42 : 50} width="24" height="18" rx="2" fill={isDark ? '#E2E8F0' : '#DCE3EC'} stroke="#64748B" strokeWidth="1" />
            <rect x="132" y={enabled ? 32 : 40} width="56" height="11" rx="2.5" fill={enabled ? amber : '#64748B'} />
          </g>

          {enabled && (
            <g>
              <rect
                x="24"
                y={90 + depth * 2}
                width="272"
                height={18 - depth * 2}
                rx="2"
                fill={isDark ? 'rgba(245, 158, 11, 0.22)' : 'rgba(217, 119, 6, 0.18)'}
                stroke={amber}
                strokeWidth="1.2"
              />
              <text x="160" y={102 + depth * 1} textAnchor="middle" fill={isDark ? '#FDE68A' : '#92400E'} fontSize="8" fontFamily="JetBrains Mono, monospace">
                0.5mm PE FOAM · COMPRESSES &amp; POPS 2.3 kHz
              </text>
            </g>
          )}

          <rect x="20" y="114" width="280" height="18" rx="2" fill={isDark ? '#1E293B' : '#334155'} stroke="var(--studio-border-strong)" />
          <text x="160" y="126" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontFamily="JetBrains Mono, monospace">PCB BOARD</text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted min-w-0">
        <span className="w-full sm:w-auto sm:flex-1 min-w-0">
          {enabled ? 'Adds a rounded, bouncy 2.3 kHz "raindrop / marble" pop on every bottom-out.' : 'Raw switch hits the bare PCB directly with flatter, drier mid-range transients.'}
        </span>
        <button type="button" onClick={() => playDemoWithMods({ peFoam: enabled ? 95 : 0 })} className="px-3 py-1.5 rounded bg-panel border border-line-strong text-amber-accent hover:border-amber-accent flex items-center gap-1.5 shrink-0 font-medium whitespace-nowrap">
          <Volume2 className="w-3.5 h-3.5" /> Hear It
        </button>
      </div>
    </div>
  );
}
