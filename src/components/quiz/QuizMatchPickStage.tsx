import { ArrowLeft, AudioLines, Check, GitCompare, Layers, Volume2 } from 'lucide-react';
import type { QuizAnswers, QuizMatch, SwitchProfile } from '../../types/switch';
import { SwitchGlyph } from '../SwitchGlyph';
import { QuizCompactMatchRow } from './QuizCompactMatchRow';

interface QuizMatchPickStageProps {
  totalSwitches: number;
  answers: QuizAnswers;
  topThree: QuizMatch[];
  valuePicks: QuizMatch[];
  wackyPicks: QuizMatch[];
  onEditAnswers: () => void;
  onCompareTopTwo: (swA: SwitchProfile, swB: SwitchProfile) => void;
  onAudition: (sw: SwitchProfile) => void;
  onTypingBurst?: (sw: SwitchProfile) => void;
  onSelectSwitch: (sw: SwitchProfile) => void;
  onRerollWacky?: () => void;
}

const RANK_ACCENTS = [
  {
    card: 'bg-surface-active border-amber-accent shadow-[0_0_20px_-10px_var(--glow-ambient)]',
    kicker: 'text-amber-tint font-semibold',
    check: 'text-amber-accent',
    glyphBox: 'border-amber-mid/40',
  },
  {
    card: 'bg-canvas border-slate-400/25 dark:border-slate-300/20 hover:border-slate-400/45',
    kicker: 'text-slate-600 dark:text-slate-300/85 font-medium',
    check: 'text-slate-500 dark:text-slate-300/75',
    glyphBox: 'border-slate-400/25 dark:border-slate-300/20',
  },
  {
    card: 'bg-canvas border-amber-800/25 dark:border-amber-600/25 hover:border-amber-700/40 dark:hover:border-amber-500/40',
    kicker: 'text-amber-800/80 dark:text-amber-300/70 font-medium',
    check: 'text-amber-700/70 dark:text-amber-400/65',
    glyphBox: 'border-amber-800/20 dark:border-amber-600/20',
  },
] as const;

export function QuizMatchPickStage({
  totalSwitches,
  answers,
  topThree,
  valuePicks,
  wackyPicks,
  onEditAnswers,
  onCompareTopTwo,
  onAudition,
  onTypingBurst,
  onSelectSwitch,
  onRerollWacky,
}: QuizMatchPickStageProps) {
  return (
    <div className="pt-5 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-[11px] font-mono text-subtle">Part 1 of 2 · Pick your switch</div>
          <h3 className="text-base sm:text-lg font-semibold text-ink">Top 3 Best Matches</h3>
          <p className="text-xs text-muted">
            Scored across <span className="font-mono tabular-nums text-ink-2">{totalSwitches}</span> switches for{' '}
            <span className="capitalize text-ink-2">{answers.soundGoal}</span> ·{' '}
            <span className="capitalize">{answers.feelType}</span> · {answers.weightClass} · {answers.boardContext.replace('-', ' ')} · {answers.environment}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEditAnswers}
            className="h-9 sm:h-8 px-3 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink hover:border-line-strong flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Edit Answers
          </button>
          {topThree.length >= 2 && (
            <button
              type="button"
              onClick={() => onCompareTopTwo(topThree[0].switchProfile, topThree[1].switchProfile)}
              className="h-9 sm:h-8 px-3 text-xs font-medium rounded-lg border border-line-strong bg-surface-active text-ink hover:border-amber-mid transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <GitCompare className="w-3.5 h-3.5 text-muted" /> Compare Top 2
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-2 @3xl/workspace:grid-cols-3 gap-3.5 items-stretch">
        {topThree.map((match, idx) => {
          const sw = match.switchProfile;
          const isLead = idx === 0;
          const accent = RANK_ACCENTS[idx] || RANK_ACCENTS[2];
          return (
            <article
              key={sw.id}
              className={`h-full flex flex-col justify-between p-4 rounded-xl border transition-[transform,border-color,background-color] duration-150 ease-out hover:-translate-y-0.5 ${accent.card}`}
            >
              <div className="space-y-3 min-w-0">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`p-1.5 rounded-lg bg-surface border shrink-0 ${accent.glyphBox}`}>
                    <SwitchGlyph sw={sw} size={38} detailed={false} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className={`font-mono text-[11px] tabular-nums ${accent.kicker}`}>
                      #{idx + 1} Match · {match.score}% fit
                    </div>
                    <h4 className="text-sm font-semibold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>{sw.name}</h4>
                  </div>
                </div>

                <div className="text-[11px] text-muted font-mono tabular-nums leading-snug pb-2.5 border-b border-line-soft">
                  {sw.brand} · <span className="capitalize">{sw.type}</span> · {sw.bottomOutForce}gf · {sw.stemMaterial}
                </div>

                <ul className="space-y-1.5 text-xs text-ink-3 leading-snug">
                  {match.reasons.map((reason, rIdx) => (
                    <li key={rIdx} className="flex items-start gap-2">
                      <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${accent.check}`} aria-hidden="true" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-line-soft space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAudition(sw)}
                    className="flex-1 h-9 sm:h-8 px-2.5 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5 shrink-0" /> Hear Key
                  </button>
                  {onTypingBurst && (
                    <button
                      type="button"
                      onClick={() => onTypingBurst(sw)}
                      className="flex-1 h-9 sm:h-8 px-2.5 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <AudioLines className="w-3.5 h-3.5 shrink-0" /> Hear Burst
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSwitch(sw)}
                  className={`w-full h-9 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    isLead
                      ? 'bg-cta text-cta-ink hover:bg-cta-hover'
                      : 'border border-line-strong bg-surface text-ink hover:border-amber-mid'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" /> Select &amp; Audition Mods
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <QuizCompactMatchRow
        kind="value"
        title="Value Picks"
        subtitle="Closely mirrors your feel, weight, and sound targets in a lower cost tier ($–$$)."
        matches={valuePicks}
        onAudition={onAudition}
        onTypingBurst={onTypingBurst}
        onSelectSwitch={onSelectSwitch}
      />

      <QuizCompactMatchRow
        kind="wacky"
        title="Calculated Wildcards"
        subtitle="Intentionally breaks away from one preference while keeping an ergonomic hook for your build."
        matches={wackyPicks}
        onAudition={onAudition}
        onTypingBurst={onTypingBurst}
        onSelectSwitch={onSelectSwitch}
        onReroll={onRerollWacky}
      />
    </div>
  );
}
