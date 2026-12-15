import { Pause, Play, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { playDemoWithMods } from './demoAudio';
import { useDemoAutoPlay } from './useDemoAutoPlay';

const PHASES = [
  { title: '1. Pre-Travel (0–1.8mm)', desc: 'Stem glides down housing rails. Smooth lube keeps this silent.', offset: 7, darkColor: '#9CA3AF', lightColor: '#475569' },
  { title: '2. Click / Tactile (2.0mm)', desc: 'Contact leaf flexes or click-bar snaps—creating the crisp high click.', offset: 16, darkColor: '#06B6D4', lightColor: '#0E7490' },
  { title: '3. Bottom-Out (4.0mm)', desc: 'Stem pole strikes bottom housing floor—creating the deep thock/clack.', offset: 26, darkColor: '#F59E0B', lightColor: '#B45309' },
  { title: '4. Top-Out Return (0mm)', desc: 'Spring pushes stem back up against top housing roof.', offset: 0, darkColor: '#A5F3FC', lightColor: '#4338CA' },
];

export function PhasesSlowMoDemo() {
  const [manualStep, setManualStep] = useState<0 | 1 | 2 | 3>(1);
  const { autoState, autoIndex, stopAuto, toggleAuto } = useDemoAutoPlay(4, 1300, 1300);
  const step = ((autoState ? autoIndex : manualStep) % PHASES.length) as 0 | 1 | 2 | 3;
  const isDark = useIsDarkTheme();
  const active = PHASES[step] || PHASES[0];
  const activeColor = isDark ? active.darkColor : active.lightColor;
  const springScale = 1 - active.offset / 68;

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-ink">4 Acoustic Phases (Slow-Motion)</span>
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
            {autoState ? 'Slow-Mo Loop' : 'Play Loop'}
          </button>
        </div>

        <button type="button" onClick={() => playDemoWithMods({}, 'kailh-box-jade')} className="px-2.5 py-1 text-xs rounded bg-panel border border-line-strong text-amber-accent hover:border-amber-accent flex items-center gap-1 font-medium whitespace-nowrap shrink-0">
          <Volume2 className="w-3.5 h-3.5" /> Hear Click + Bottom-Out
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {PHASES.map((p, i) => (
          <button
            key={p.title}
            type="button"
            onClick={() => {
              stopAuto();
              setManualStep(i as 0 | 1 | 2 | 3);
            }}
            className={`px-2 py-1.5 text-[11px] rounded border text-left transition-colors ${step === i ? 'border-amber-accent bg-amber-soft text-ink font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'}`}
          >
            {p.title.split(' (')[0]}
          </button>
        ))}
      </div>

      <div className="bg-canvas border border-line rounded-md p-3 flex flex-col min-[380px]:flex-row items-center gap-3 sm:gap-4 min-w-0">
        <svg viewBox="0 0 116 94" className="w-24 sm:w-26 h-20 sm:h-22 shrink-0">
          <rect x="20" y="36" width="76" height="46" rx="3" fill={isDark ? '#1F242B' : '#334155'} stroke="var(--studio-border-strong)" />
          <g transform={`translate(58, 78) scale(1, ${springScale}) translate(-58, -78)`} style={{ transition: 'transform 220ms ease' }}>
            <path d="M51 78 L65 72 L51 66 L65 60 L51 54 L65 48 L58 43" fill="none" stroke={isDark ? '#94A3B8' : '#CBD5E1'} strokeWidth="1.8" strokeLinejoin="round" />
          </g>
          {step === 2 && <ellipse cx="58" cy="76" rx="22" ry="4" fill="none" stroke={activeColor} strokeWidth="2" />}
          {step === 1 && <circle cx="76" cy="52" r="6" fill={activeColor} fillOpacity="0.3" stroke={activeColor} strokeWidth="1.5" />}
          <g transform={`translate(0, ${active.offset})`} style={{ transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <rect x="45" y="10" width="26" height="38" rx="2" fill={activeColor} />
            <rect x="30" y="4" width="56" height="10" rx="2" fill={isDark ? '#475569' : '#64748B'} />
          </g>
        </svg>
        <div className="space-y-1 text-xs min-w-0 w-full">
          <div className="font-semibold" style={{ color: activeColor }}>{active.title}</div>
          <p className="text-muted leading-relaxed">{active.desc}</p>
        </div>
      </div>
    </div>
  );
}
