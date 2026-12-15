import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { playDemoWithMods } from './demoAudio';
import { getStrokeDepth, useDemoAutoPlay } from './useDemoAutoPlay';

export function LubeDemo() {
  const [manualLubed, setManualLubed] = useState(true);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(2, 2600, 1600);
  const lubed = autoState ? autoIndex === 1 : manualLubed;
  const isDark = useIsDarkTheme();

  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const amber = isDark ? '#F59E0B' : '#B45309';
  const depth = getStrokeDepth(phase);
  const waveShift = Math.sin(phase * Math.PI * 4) * 5;

  const smoothPath = `M110 66 Q140 ${42 + waveShift} 170 66 T230 66 T296 66`;
  const scratchPath = `M110 66 L120 ${42 + waveShift} L130 88 L140 ${38 - waveShift} L150 90 L160 ${44 + waveShift} L170 86 L180 ${40 - waveShift} L190 86 L200 ${48 + waveShift} L212 82 L228 58 L244 76 L260 62 L296 66`;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">Krytox 205g0 Lube (Smoothness)</span>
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
              setManualLubed(false);
              playDemoWithMods({ lube205g0: 0 });
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${!lubed ? 'bg-panel text-ink font-semibold' : 'text-muted hover:text-ink'}`}
          >
            Dry Stock
          </button>
          <button
            type="button"
            onClick={() => {
              stopAuto();
              setManualLubed(true);
              playDemoWithMods({ lube205g0: 90 });
            }}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${lubed ? 'bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'}`}
          >
            Lubed 205g0
          </button>
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3">
        <svg viewBox="0 0 320 136" className="w-full h-34">
          {/* Housing rail */}
          <rect x="40" y="18" width="16" height="96" rx="2" fill={isDark ? '#1F2937' : '#334155'} stroke="var(--studio-border-strong)" />
          {/* Lube film layer */}
          {lubed && <rect x="55" y="22" width="5" height="88" rx="2" fill={cyan} opacity="0.88" />}
          {/* Sliding stem */}
          <g transform={`translate(0, ${depth * 18})`}>
            <rect x="61" y="22" width="22" height="58" rx="2" fill={isDark ? '#E2E8F0' : '#DCE3EC'} stroke="#64748B" strokeWidth="1" />
            {!lubed && depth > 0.1 && depth < 0.9 && (
              <g stroke={amber} strokeWidth="1.5">
                <line x1="57" y1="34" x2="52" y2="30" />
                <line x1="57" y1="50" x2="51" y2="50" />
                <line x1="57" y1="66" x2="52" y2="70" />
              </g>
            )}
          </g>

          <text x="110" y="20" fill={lubed ? cyan : amber} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {lubed ? 'DAMPED HIGH FREQUENCIES (SILKY)' : 'UNLUBED RAIL SCRATCH & PING'}
          </text>

          <path d={lubed ? smoothPath : scratchPath} fill="none" stroke={lubed ? cyan : amber} strokeWidth={lubed ? '2.4' : '1.9'} strokeLinecap="round" strokeLinejoin="round" />

          <text x="110" y="118" fill="var(--studio-subtle)" fontSize="8" fontFamily="JetBrains Mono, monospace">
            {lubed ? 'Thin PTFE grease silences plastic friction' : 'Micro-roughness adds 4–7 kHz scratch'}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted min-w-0">
        <span className="w-full sm:w-auto sm:flex-1 min-w-0">
          {lubed ? 'Coats stem rails and springs to eliminate sandy scratch and metallic ping.' : 'Dry nylon rails exhibit audible friction and faint spring resonance.'}
        </span>
        <button type="button" onClick={() => playDemoWithMods({ lube205g0: lubed ? 90 : 0 })} className="px-3 py-1.5 rounded bg-panel border border-line-strong text-cyan-accent hover:border-cyan-accent flex items-center gap-1.5 shrink-0 font-medium whitespace-nowrap">
          <Volume2 className="w-3.5 h-3.5" /> Hear It
        </button>
      </div>
    </div>
  );
}
