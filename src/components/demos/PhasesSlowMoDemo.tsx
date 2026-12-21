import { useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { buildHelicalSpringPath } from './demoPhysics';
import { DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

const PHASES = [
  {
    short: '1. Pre-Travel',
    range: '0.0–1.8 mm',
    title: 'Pre-Travel Glide',
    desc: 'Your finger begins pushing the stem down the inner rails. Good factory or hand lube keeps this initial movement silky quiet.',
    offset: 8,
    leafBend: 0,
    clickSnap: false,
    impact: false,
    topOut: false,
  },
  {
    short: '2. Trigger',
    range: '1.8–2.2 mm',
    title: 'Click / Tactile Actuation',
    desc: 'The stem legs push past the copper contact leaf or flick the click bar—sending the electrical keystroke signal and sharp acoustic snap.',
    offset: 19,
    leafBend: 1,
    clickSnap: true,
    impact: false,
    topOut: false,
  },
  {
    short: '3. Bottom-Out',
    range: '3.6–4.0 mm',
    title: 'Bottom-Out Impact',
    desc: 'The stem pole or side rails slam into the bottom housing floor. This generates the deep thock or bright clack you hear most clearly.',
    offset: 30,
    leafBend: 0.65,
    clickSnap: false,
    impact: true,
    topOut: false,
  },
  {
    short: '4. Return',
    range: '0.0 mm',
    title: 'Top-Out Return',
    desc: 'The compressed coiled spring snaps the stem upward against the top housing ceiling, finishing the keystroke with a crisp upstroke pop.',
    offset: 0,
    leafBend: 0,
    clickSnap: false,
    impact: false,
    topOut: true,
  },
];

export function PhasesSlowMoDemo() {
  const [manualStep, setManualStep] = useState<0 | 1 | 2 | 3>(1);
  const { autoState, autoIndex, stopAuto, toggleAuto } = useDemoAutoPlay(4, 850, 850);
  const step = ((autoState ? autoIndex : manualStep) % PHASES.length) as 0 | 1 | 2 | 3;
  const active = PHASES[step] || PHASES[0];
  const p = useDemoPalette();

  const springScale = Math.max(0.45, 1 - active.offset / 60);
  const springPath = buildHelicalSpringPath(106, 98, 148, 12, 6);
  const leafPath = active.clickSnap
    ? 'M144 148 L144 106 Q131 95 123 85'
    : active.leafBend > 0
      ? 'M144 148 L144 106 Q136 96 131 88'
      : 'M144 148 L144 106 L138 90';

  return (
    <DemoShell
      title="4 Acoustic Phases (Slow-Mo)"
      subtitle="Every single keystroke creates up to four distinct sound moments"
      autoState={autoState}
      autoLabel={autoState ? 'Slow-Mo Loop' : 'Play Loop'}
      onToggleAuto={toggleAuto}
      stageTagLeft={`${active.short.toUpperCase()} · ${active.range}`}
      stageTagRight={`STAGE ${step + 1} / 4`}
      stageChildren={
        <div className="w-full h-full flex flex-col justify-between gap-2 min-w-0">
          <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 min-w-0 px-1">
            <svg viewBox="0 0 212 176" className="w-40 sm:w-48 h-32 sm:h-40 shrink-0" aria-label="4-phase slow-motion switch cross-section">
              <DemoSvgDefs idPrefix="phases" p={p} />
              <g transform="translate(0, 6)">

              {/* Bottom housing + pins */}
              <path d="M36 96 L176 96 L168 152 L44 152 Z" fill="url(#phases-housing-bot)" stroke={p.housingEdge} strokeWidth="1.4" />
              <rect x="102" y="152" width="8" height="10" rx="1.5" fill={p.neutralMid} />
              <rect x="64" y="152" width="4" height="9" rx="1" fill={p.pcbPad} />
              <rect x="144" y="152" width="4" height="9" rx="1" fill={p.pcbPad} />

              {/* Top housing shell */}
              <path d="M48 56 L164 56 L176 96 L36 96 Z" fill="url(#phases-housing-top)" stroke={active.topOut ? p.accent : p.housingEdge} strokeWidth="1.4" />

              {/* Top-out impact highlight */}
              {active.topOut && (
                <line x1="62" y1="56" x2="150" y2="56" stroke={p.accentBright} strokeWidth="3.5" strokeLinecap="round" />
              )}

              {/* Helical coiled spring */}
              <g
                transform={`translate(106, 148) scale(1, ${springScale}) translate(-106, -148)`}
                style={{ transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                <path
                  d={springPath}
                  fill="none"
                  stroke={active.impact ? p.accent : p.neutralHigh}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </g>

              {/* Copper contact leaf */}
              <path
                d={leafPath}
                fill="none"
                stroke={active.clickSnap ? p.accentBright : p.accent}
                strokeWidth={active.clickSnap ? '3' : '2.3'}
                strokeLinecap="round"
              />

              {/* Click bar snap arc */}
              <path
                d={active.clickSnap ? 'M58 112 Q74 122 92 100' : 'M58 112 L86 112'}
                fill="none"
                stroke={active.clickSnap ? p.accentBright : p.neutralMid}
                strokeWidth={active.clickSnap ? '2.8' : '2'}
                strokeLinecap="round"
              />

              {/* Actuation burst */}
              {active.clickSnap && (
                <g>
                  <circle cx="92" cy="100" r="11" fill={p.accentSoft} stroke={p.accent} strokeWidth="1.5" />
                  <circle cx="128" cy="90" r="9" fill={p.accentSoft} stroke={p.accentBright} strokeWidth="1.4" />
                </g>
              )}

              {/* Bottom-out impact ring */}
              {active.impact && (
                <ellipse cx="106" cy="144" rx="34" ry="6" fill="none" stroke={p.accent} strokeWidth="2.4" />
              )}

              {/* Moving stem + keycap */}
              <g transform={`translate(0, ${active.offset})`} style={{ transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
                <rect x="86" y="42" width="40" height="58" rx="3" fill={active.impact || active.clickSnap ? 'url(#phases-accent-v)' : 'url(#phases-stem)'} stroke={p.stemEdge} strokeWidth="1.2" />
                <rect x="102" y="100" width="8" height="14" rx="2" fill={active.impact || active.clickSnap ? p.accent : p.stemFill} />
                <rect x="101" y="28" width="10" height="14" fill={active.impact || active.clickSnap ? p.accent : p.stemFill} />
                <path d="M58 8 L154 8 L162 32 L50 32 Z" fill="url(#phases-keycap)" stroke={active.impact || active.clickSnap ? p.accent : p.housingEdge} strokeWidth="1.5" />
                <text x="106" y="24" textAnchor="middle" fill="#E5E7EB" fontSize="8" fontFamily="JetBrains Mono, monospace">
                  KEY
                </text>
              </g>
              </g>
            </svg>

            <div className="space-y-1.5 text-center sm:text-left max-w-[260px] min-w-0">
              <div className="text-sm font-bold text-ink leading-snug">{active.title}</div>
              <p className="text-xs text-muted leading-relaxed">{active.desc}</p>
            </div>
          </div>

          {/* 4-segment interactive phase timeline track */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-1">
            {PHASES.map((ph, i) => {
              const isCurrent = step === i;
              return (
                <button
                  key={ph.short}
                  type="button"
                  onClick={() => {
                    stopAuto();
                    setManualStep(i as 0 | 1 | 2 | 3);
                  }}
                  aria-pressed={isCurrent}
                  className={`px-2 py-1.5 text-left rounded-lg border transition-colors min-w-0 ${
                    isCurrent
                      ? 'border-amber-mid bg-amber-soft text-amber-tint'
                      : 'border-line bg-surface/65 text-muted hover:text-ink hover:border-line-strong'
                  }`}
                >
                  <div className="text-[11px] font-semibold truncate">{ph.short}</div>
                  <div className="font-mono text-[9.5px] opacity-75 truncate">{ph.range}</div>
                </button>
              );
            })}
          </div>
        </div>
      }
      stageClassName="min-h-[250px] sm:h-[268px]"
      description="Clicking the button on the right plays a click-bar switch so you can pick out the crisp actuation snap separate from the deeper bottom-out."
      metricBadge="Tip: Switch mods affect each phase independently (lube targets #1, film targets #4)."
      audioLabel="Hear Click + Bottom-Out"
      onPlayAudio={() => playDemoWithMods({}, 'kailh-box-jade')}
    />
  );
}
