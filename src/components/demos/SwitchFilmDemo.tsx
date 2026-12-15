import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { playDemoWithMods } from './demoAudio';
import { getStrokeDepth, useDemoAutoPlay } from './useDemoAutoPlay';

export function SwitchFilmDemo() {
  const [manualFilmed, setManualFilmed] = useState(true);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(2, 2600, 1500);
  const filmed = autoState ? autoIndex === 1 : manualFilmed;
  const isDark = useIsDarkTheme();

  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const amber = isDark ? '#F59E0B' : '#B45309';
  const depth = getStrokeDepth(phase);
  const wobbleX = !filmed && depth > 0.2 ? Math.sin(phase * Math.PI * 16) * 2.8 : 0;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">Switch Films (Housing Tightness)</span>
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
          <button
            type="button"
            onClick={() => {
              stopAuto();
              setManualFilmed(false);
              playDemoWithMods({ switchFilm: false });
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${!filmed ? 'bg-panel text-ink font-semibold' : 'text-muted hover:text-ink'}`}
          >
            Unfilmed
          </button>
          <button
            type="button"
            onClick={() => {
              stopAuto();
              setManualFilmed(true);
              playDemoWithMods({ switchFilm: true });
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${filmed ? 'bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'}`}
          >
            Filmed (0.15mm)
          </button>
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3">
        <svg viewBox="0 0 320 136" className="w-full h-34">
          <text x="160" y="17" textAnchor="middle" fill={filmed ? cyan : amber} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {filmed ? 'PORON FILM SEALS SEAM · ZERO TOP CHATTER' : 'LOOSE TOP HOUSING RATTLES ON RETURN'}
          </text>
          {/* Bottom housing */}
          <path d="M84 88 L236 88 L226 122 L94 122 Z" fill={isDark ? '#1E293B' : '#334155'} stroke="var(--studio-border-strong)" />
          {/* Film gasket */}
          {filmed && (
            <rect x="82" y="82" width="156" height="6" rx="1.5" fill={cyan} />
          )}
          {/* Top housing (wobbles when unfilmed) */}
          <g transform={`translate(${wobbleX}, ${filmed ? 0 : -3})`}>
            <path d="M104 50 L216 50 L236 82 L84 82 Z" fill={isDark ? '#334155' : '#475569'} stroke={filmed ? cyan : amber} strokeWidth="1.4" />
            <rect x="146" y={34 + depth * 8} width="28" height="16" rx="2" fill={isDark ? '#E2E8F0' : '#DCE3EC'} stroke="#64748B" />
          </g>
          {/* Seam chatter arrows if unfilmed */}
          {!filmed && (
            <g stroke={amber} strokeWidth="1.5" fill="none">
              <path d="M76 84 L62 78 M76 88 L60 90" />
              <path d="M244 84 L258 78 M244 88 L260 90" />
            </g>
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted min-w-0">
        <span className="w-full sm:w-auto sm:flex-1 min-w-0">
          {filmed ? '0.15mm film fills tolerance gaps between top and bottom housing for a deeper, cleaner top-out.' : 'Loose top housings vibrate sideways during rapid typing, adding thin plastic rattle.'}
        </span>
        <button type="button" onClick={() => playDemoWithMods({ switchFilm: filmed })} className="px-3 py-1.5 rounded bg-panel border border-line-strong text-cyan-accent hover:border-cyan-accent flex items-center gap-1.5 shrink-0 font-medium whitespace-nowrap">
          <Volume2 className="w-3.5 h-3.5" /> Hear It
        </button>
      </div>
    </div>
  );
}
