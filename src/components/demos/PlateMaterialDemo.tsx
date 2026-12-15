import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { PlateMaterial } from '../../types/switch';
import { playDemoWithMods } from './demoAudio';
import { getStrokeDepth, useDemoAutoPlay } from './useDemoAutoPlay';

const PLATES: Array<{ id: PlateMaterial; label: string; flexPx: number; desc: string; tag: string }> = [
  { id: 'pom', label: 'POM / PC', flexPx: 8, tag: 'SOFT FLEX · DEEP THOCK', desc: 'Flexible polymer absorbs harsh treble and bends gently under heavy keystrokes for a warm low-mid thock.' },
  { id: 'fr4', label: 'FR4 / Alu', flexPx: 4, tag: 'BALANCED · CLEAN POP', desc: 'Fiberglass or aluminum gives medium stiffness with crisp note separation without excessive metallic ring.' },
  { id: 'brass', label: 'Brass', flexPx: 1, tag: 'RIGID · BRIGHT CLACK', desc: 'Dense metal plate refuses to flex, projecting bright upper harmonics and sharp bottom-out clack.' },
];

export function PlateMaterialDemo() {
  const [manualIdx, setManualIdx] = useState(0);
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(3, 2700, 1600);
  const idx = (autoState ? autoIndex : manualIdx) % PLATES.length;
  const active = PLATES[idx] || PLATES[0];
  const isDark = useIsDarkTheme();

  const amber = isDark ? '#F59E0B' : '#B45309';
  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const emerald = isDark ? '#34D399' : '#047857';
  const color = idx === 0 ? cyan : idx === 1 ? emerald : amber;
  const depth = getStrokeDepth(phase);
  const bend = depth * active.flexPx;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">Plate Stiffness &amp; Resonance</span>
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
          {PLATES.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                stopAuto();
                setManualIdx(i);
                playDemoWithMods({ plateMaterial: p.id });
              }}
              className={`px-2.5 py-1 text-xs rounded whitespace-nowrap transition-colors ${idx === i ? 'bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3">
        <svg viewBox="0 0 320 134" className="w-full h-34">
          {/* Sound wave strictly above keycap */}
          <path
            d={`M114 26 Q160 ${10 - depth * 5} 206 26`}
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            opacity={depth > 0.65 ? 0.9 : 0.25}
          />
          {/* Gasket mounts at sides */}
          <rect x="20" y="74" width="14" height="14" rx="2" fill={isDark ? '#334155' : '#64748B'} />
          <rect x="286" y="74" width="14" height="14" rx="2" fill={isDark ? '#334155' : '#64748B'} />
          {/* Bending plate beam */}
          <path
            d={`M34 81 Q160 ${81 + bend * 1.9} 286 81`}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* Switch sitting on plate */}
          <g transform={`translate(0, ${bend * 0.9})`}>
            <rect x="134" y="50" width="52" height="28" rx="3" fill={isDark ? '#27272A' : '#475569'} stroke="var(--studio-border-strong)" />
            <rect x="148" y={32 + depth * 9} width="24" height="16" rx="2" fill={color} />
          </g>
          <text x="160" y="120" textAnchor="middle" fill={color} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            {active.tag} · FLEX {active.flexPx}mm SCALE
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted min-w-0">
        <span className="w-full sm:w-auto sm:flex-1 min-w-0">{active.desc}</span>
        <button type="button" onClick={() => playDemoWithMods({ plateMaterial: active.id })} className="px-3 py-1.5 rounded bg-panel border border-line-strong text-amber-accent hover:border-amber-accent flex items-center gap-1.5 shrink-0 font-medium whitespace-nowrap">
          <Volume2 className="w-3.5 h-3.5" /> Hear Plate
        </button>
      </div>
    </div>
  );
}
