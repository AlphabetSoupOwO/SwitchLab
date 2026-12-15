import { ArrowLeft, AudioLines, CheckCircle2, GitCompare, Layers, Volume2 } from 'lucide-react';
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
    <div className="pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono text-amber-accent mb-1">PART 1 OF 2 · PICK YOUR SWITCH</div>
          <h3 className="text-lg font-semibold text-ink">Top 3 Best Matches — Plus Value &amp; Wildcard Picks</h3>
          <p className="text-xs text-muted">
            Scored across {totalSwitches} switches using your 10-point profile (<span className="capitalize text-amber-accent">{answers.soundGoal}</span> ·{' '}
            <span className="capitalize">{answers.feelType}</span> · {answers.weightClass} · {answers.boardContext.replace('-', ' ')} · {answers.environment}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEditAnswers}
            className="px-3 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded border border-line-strong bg-canvas text-ink-3 hover:text-ink flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Edit Answers
          </button>
          {topThree.length >= 2 && (
            <button
              type="button"
              onClick={() => onCompareTopTwo(topThree[0].switchProfile, topThree[1].switchProfile)}
              className="px-3.5 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-md border border-[#06B6D4]/50 bg-[#06B6D4]/10 text-cyan-tint hover:bg-[#06B6D4]/20 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <GitCompare className="w-3.5 h-3.5" /> Compare Top 2
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-2 @3xl/workspace:grid-cols-3 gap-4">
        {topThree.map((match, idx) => {
          const sw = match.switchProfile;
          return (
            <article
              key={sw.id}
              className={`flex flex-col justify-between p-4 rounded-lg border ${
                idx === 0 ? 'bg-surface-active border-[#F59E0B]/60' : 'bg-canvas border-line'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3 min-w-0">
                  <SwitchGlyph sw={sw} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-xs text-amber-accent tabular-nums">#{idx + 1} Best Match · {match.score}% Fit</div>
                    <h4 className="text-sm font-bold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>{sw.name}</h4>
                  </div>
                </div>

                <div className="text-xs text-muted font-mono tabular-nums leading-snug">
                  {sw.brand} · <span className="capitalize">{sw.type}</span> · {sw.bottomOutForce}gf · {sw.stemMaterial}
                </div>

                <ul className="space-y-1.5 text-xs text-ink-3">
                  {match.reasons.map((reason, rIdx) => (
                    <li key={rIdx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-accent shrink-0 mt-0.5" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-line space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAudition(sw)}
                    className="flex-1 py-2 px-3 text-xs font-medium rounded border border-line-strong bg-surface text-ink hover:border-[#F59E0B] flex items-center justify-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-accent" /> Hear Key
                  </button>
                  {onTypingBurst && (
                    <button
                      type="button"
                      onClick={() => onTypingBurst(sw)}
                      className="flex-1 py-2 px-3 text-xs font-medium rounded border border-line-strong bg-surface text-ink hover:border-[#06B6D4] flex items-center justify-center gap-1.5"
                    >
                      <AudioLines className="w-3.5 h-3.5 text-cyan-accent" /> Hear Burst
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSwitch(sw)}
                  className="w-full py-2.5 px-3 text-xs font-semibold rounded bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#9A4108] dark:hover:bg-[#FBBF24] flex items-center justify-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" /> Select &amp; Audition Mod Builds
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <QuizCompactMatchRow
        kind="value"
        title="Value Picks — Close Match, Better Tier Value"
        subtitle="Closely mirrors your feel, weight, and sound targets in a lower cost tier ($–$$)."
        matches={valuePicks}
        onAudition={onAudition}
        onTypingBurst={onTypingBurst}
        onSelectSwitch={onSelectSwitch}
      />

      <QuizCompactMatchRow
        kind="wacky"
        title="Wacky Calculated Wildcards — Unexpected Twists You Might Love"
        subtitle="Intentionally breaks away from one of your preferences while keeping an ergonomic hook calculated for your build."
        matches={wackyPicks}
        onAudition={onAudition}
        onTypingBurst={onTypingBurst}
        onSelectSwitch={onSelectSwitch}
        onReroll={onRerollWacky}
      />
    </div>
  );
}
