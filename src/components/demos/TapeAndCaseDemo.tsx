import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { playDemoWithMods } from './demoAudio';
import { useDemoAutoPlay } from './useDemoAutoPlay';

export function TapeAndCaseDemo() {
  const [manualTape, setManualTape] = useState(2);
  const [manualFoam, setManualFoam] = useState(80);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(3, 2500, 1400);

  const tapeLayers = autoState ? (autoIndex === 0 ? 0 : autoIndex === 1 ? 2 : 3) : manualTape;
  const caseFoam = autoState ? (autoIndex === 0 ? 0 : 85) : manualFoam;
  const isDark = useIsDarkTheme();
  const cyan = isDark ? '#06B6D4' : '#0891B2';
  const amber = isDark ? '#F59E0B' : '#D97706';
  const rayProgress = (phase * 1.4) % 1;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">Tempest Tape + Case Foam</span>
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

        <div className="flex flex-wrap items-center gap-1.5 max-w-full">
          <button
            type="button"
            onClick={() => {
              stopAuto();
              const next = tapeLayers === 0 ? 3 : 0;
              setManualTape(next);
              playDemoWithMods({ tapeMod: next, caseFoam });
            }}
            className={`px-2.5 py-1 text-xs rounded border whitespace-nowrap transition-colors ${tapeLayers > 0 ? 'border-[#D97706]/60 bg-amber-soft text-amber-tint font-semibold' : 'border-line text-muted hover:text-ink'}`}
          >
            Tape: {tapeLayers}L
          </button>
          <button
            type="button"
            onClick={() => {
              stopAuto();
              const next = caseFoam > 0 ? 0 : 85;
              setManualFoam(next);
              playDemoWithMods({ tapeMod: tapeLayers, caseFoam: next });
            }}
            className={`px-2.5 py-1 text-xs rounded border whitespace-nowrap transition-colors ${caseFoam > 0 ? 'border-[#0891B2]/60 bg-cyan-soft text-cyan-tint font-semibold' : 'border-line text-muted hover:text-ink'}`}
          >
            Case Foam: {caseFoam > 0 ? 'On' : 'Empty'}
          </button>
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3">
        <svg viewBox="0 0 320 144" className="w-full h-36">
          <rect x="30" y="14" width="260" height="16" rx="2" fill={isDark ? '#1E293B' : '#334155'} stroke="var(--studio-border-strong)" />
          <text x="160" y="25" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontFamily="JetBrains Mono, monospace">PCB UNDERSIDE</text>

          {Array.from({ length: tapeLayers }).map((_, i) => (
            <rect key={i} x="34" y={33 + i * 5} width="252" height="4" rx="1" fill={amber} opacity={0.9 - i * 0.14} />
          ))}

          {/* Animated acoustic reflection rays strictly below tape without crossing PCB text */}
          {tapeLayers > 0 && (
            <g stroke={amber} strokeWidth="1.6" fill="none" opacity={1 - rayProgress * 0.55}>
              <path d={`M95 ${53 + rayProgress * 8} L105 ${48 + rayProgress * 3} L115 ${53 + rayProgress * 8}`} />
              <path d={`M150 ${53 + rayProgress * 8} L160 ${48 + rayProgress * 3} L170 ${53 + rayProgress * 8}`} />
              <path d={`M205 ${53 + rayProgress * 8} L215 ${48 + rayProgress * 3} L225 ${53 + rayProgress * 8}`} />
            </g>
          )}

          {caseFoam > 0 ? (
            <g>
              <rect x="30" y="72" width="260" height="24" rx="2" fill={isDark ? 'rgba(6, 182, 212, 0.18)' : 'rgba(8, 145, 178, 0.14)'} stroke={cyan} />
              <circle cx={85 + rayProgress * 55} cy="84" r="3" fill={cyan} opacity={1 - rayProgress} />
              <circle cx={235 - rayProgress * 55} cy="84" r="3" fill={cyan} opacity={1 - rayProgress} />
            </g>
          ) : (
            <g stroke={isDark ? '#94A3B8' : '#64748B'} strokeWidth="1.4" strokeDasharray="3 3" fill="none">
              <path d="M70 70 L115 96 L160 70 L205 96 L250 70" strokeDashoffset={-rayProgress * 24} />
            </g>
          )}

          <rect x="20" y="102" width="280" height="14" rx="2" fill={isDark ? '#334155' : '#475569'} />
          <text x="160" y="133" textAnchor="middle" fill={caseFoam > 0 ? (isDark ? '#22D3EE' : '#0E7490') : (isDark ? '#FBBF24' : '#B45309')} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {caseFoam > 0 ? 'PORON FOAM ABSORBS HOLLOW RING' : 'EMPTY CAVITY = METALLIC CASE PING'}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted min-w-0">
        <span className="w-full sm:w-auto sm:flex-1 min-w-0">Tape reflects warm low-mids upward; case foam soaks up hollow metallic echo.</span>
        <button type="button" onClick={() => playDemoWithMods({ tapeMod: tapeLayers, caseFoam })} className="px-3 py-1.5 rounded bg-panel border border-line-strong text-amber-accent hover:border-amber-accent flex items-center gap-1.5 shrink-0 font-medium whitespace-nowrap">
          <Volume2 className="w-3.5 h-3.5" /> Hear It
        </button>
      </div>
    </div>
  );
}
