import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { SwitchType } from '../../types/switch';
import { playDemoWithMods } from './demoAudio';
import { getStrokeDepth, useDemoAutoPlay } from './useDemoAutoPlay';

const TYPES: SwitchType[] = ['linear', 'tactile', 'clicky'];

function evalCurvePoint(mode: SwitchType, t: number): { x: number; y: number; gf: number } {
  const x = 35 + t * 250;
  if (mode === 'linear') {
    return { x, y: 86 - t * 58, gf: Math.round(35 + t * 30) };
  }
  if (mode === 'tactile') {
    const bump = Math.exp(-Math.pow((t - 0.34) / 0.14, 2)) * 34;
    const y = 86 - t * 58 - bump;
    return { x, y: Math.max(20, y), gf: Math.round(34 + t * 28 + bump * 0.65) };
  }
  const snap = t < 0.36 ? Math.exp(-Math.pow((t - 0.32) / 0.12, 2)) * 42 : t < 0.48 ? -8 : 0;
  const y = 86 - t * 58 - snap;
  return { x, y: Math.max(18, Math.min(86, y)), gf: Math.round(36 + t * 28 + snap * 0.7) };
}

export function ForceCurveDemo() {
  const [manualMode, setManualMode] = useState<SwitchType>('tactile');
  const [pinnedStage, setPinnedStage] = useState<'auto' | 'rest' | 'bump' | 'bottom'>('auto');
  const { autoState, autoIndex, phase, stopAuto, toggleAuto } = useDemoAutoPlay(3, 3000, 1900);
  const mode = autoState ? TYPES[autoIndex] : manualMode;
  const isDark = useIsDarkTheme();

  const cyan = isDark ? '#06B6D4' : '#0E7490';
  const amber = isDark ? '#F59E0B' : '#B45309';
  const t = pinnedStage === 'rest' ? 0 : pinnedStage === 'bump' ? 0.38 : pinnedStage === 'bottom' ? 1 : getStrokeDepth(phase);
  const pt = evalCurvePoint(mode, t);
  const curveD = mode === 'linear' ? 'M35 86 L285 28' : mode === 'tactile' ? 'M35 86 Q105 20 140 58 L285 28' : 'M35 86 L118 19 L142 66 L285 28';
  const sampleId = mode === 'linear' ? 'gateron-oil-king' : mode === 'tactile' ? 'gazzew-boba-u4t' : 'kailh-box-jade';

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">How Force Curves Work</span>
          <button
            type="button"
            onClick={() => {
              setPinnedStage('auto');
              toggleAuto();
            }}
            className={`px-2 py-0.5 text-[11px] font-medium rounded border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              autoState
                ? 'border-indigo-accent/40 bg-indigo-soft text-indigo-accent'
                : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            {autoState ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {autoState ? 'Auto-Demo' : 'Auto Tour'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded bg-canvas border border-line max-w-full">
          {TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                stopAuto();
                setManualMode(type);
                setPinnedStage('auto');
                playDemoWithMods({}, type === 'linear' ? 'gateron-oil-king' : type === 'tactile' ? 'gazzew-boba-u4t' : 'kailh-box-jade');
              }}
              className={`px-2.5 py-1 text-xs rounded capitalize whitespace-nowrap transition-colors ${mode === type ? 'bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'}`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-3">
        <svg viewBox="0 0 320 124" className="w-full h-32">
          <line x1="35" y1="92" x2="295" y2="92" stroke="var(--studio-border-strong)" />
          <line x1="35" y1="14" x2="35" y2="92" stroke="var(--studio-border-strong)" />
          <line x1="130" y1="14" x2="130" y2="92" stroke={amber} strokeDasharray="3 3" strokeOpacity="0.45" />
          <path d={curveD} fill="none" stroke={cyan} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx={pt.x} cy={pt.y} r="8" fill={amber} fillOpacity="0.2" />
          <circle cx={pt.x} cy={pt.y} r="4.8" fill={amber} />
          <text x="165" y="112" textAnchor="middle" fill="var(--studio-muted)" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            TRAVEL {(t * 4.0).toFixed(1)}mm · FORCE {pt.gf}gf · {mode.toUpperCase()}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
          {([
            { id: 'auto', label: 'Live Stroke' },
            { id: 'rest', label: '1. Top (0mm)' },
            { id: 'bump', label: '2. Trigger' },
            { id: 'bottom', label: '3. Bottom-Out' },
          ] as const).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setPinnedStage(s.id)}
              className={`px-2.5 py-1 text-xs rounded border whitespace-nowrap transition-colors ${pinnedStage === s.id ? 'border-amber-accent bg-amber-soft text-amber-tint font-semibold' : 'border-line text-muted hover:text-ink'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => playDemoWithMods({}, sampleId)} className="px-2.5 py-1 text-xs rounded bg-panel border border-line-strong text-cyan-accent hover:border-cyan-accent flex items-center gap-1 shrink-0 font-medium whitespace-nowrap">
          <Volume2 className="w-3.5 h-3.5" /> Hear {mode}
        </button>
      </div>
    </div>
  );
}
