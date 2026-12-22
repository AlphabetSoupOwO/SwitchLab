import { useState } from 'react';
import { Award, Check, Copy, RotateCcw } from 'lucide-react';
import {
  buildTriviaShareText, type TriviaBestRecord, type TriviaQuizKind, type TriviaRoundResult,
} from '../../utils/triviaShared';

interface TriviaScorecardViewProps {
  kind: TriviaQuizKind;
  diffLabel: string;
  score: number;
  results: TriviaRoundResult[];
  maxStreak: number;
  clearedAllEndless?: boolean;
  bestRecord: TriviaBestRecord;
  onPlayAgain: () => void;
  onChangeDifficulty: () => void;
}

function getRankTitle(kind: TriviaQuizKind, pct: number, clearedAllEndless?: boolean): string {
  if (clearedAllEndless) return kind === 'nerd-lab' ? 'Grandmaster Acoustic Savant' : 'Switch Encyclopedia Master';
  if (pct >= 90) return kind === 'nerd-lab' ? 'Lead Telemetry Engineer' : 'Switch Sommelier';
  if (pct >= 70) return kind === 'nerd-lab' ? 'Spectrum Specialist' : 'Enthusiast Tactician';
  if (pct >= 45) return kind === 'nerd-lab' ? 'Lab Apprentice' : 'Curious Hobbyist';
  return 'Bench Newcomer';
}

export function TriviaScorecardView({
  kind, diffLabel, score, results, maxStreak, clearedAllEndless, bestRecord, onPlayAgain, onChangeDifficulty,
}: TriviaScorecardViewProps) {
  const [copiedFmt, setCopiedFmt] = useState<'discord' | 'reddit' | null>(null);
  const correctCount = results.filter((r) => r.correct).length;
  const hintsUsed = results.filter((r) => r.usedHint).length;
  const pct = results.length ? Math.round((correctCount / results.length) * 100) : 0;
  const sharePreview = buildTriviaShareText({ kind, diffLabel, score, results, maxStreak, clearedAllEndless, format: 'discord' });

  const copyShare = async (format: 'discord' | 'reddit') => {
    const text = buildTriviaShareText({ kind, diffLabel, score, results, maxStreak, clearedAllEndless, format });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFmt(format);
      window.setTimeout(() => setCopiedFmt(null), 2200);
    } catch { /* ignore clipboard errors */ }
  };

  return (
    <div className="pt-4 space-y-4">
      <div className="p-4 sm:p-5 rounded-xl border border-line bg-canvas space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line-soft">
          <div className="flex items-start gap-3">
            <Award className="w-5 h-5 text-amber-accent shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono text-subtle">
                {diffLabel} · {clearedAllEndless ? 'Full Endless Catalog Cleared' : 'Session Scorecard'}
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-ink">{getRankTitle(kind, pct, clearedAllEndless)}</h3>
              <p className="text-xs text-muted font-mono tabular-nums">
                Personal best: {bestRecord.bestScore} pts · {bestRecord.bestRounds} rounds · {bestRecord.bestStreak} streak
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 min-[420px]:grid-cols-4 gap-3 font-mono text-xs tabular-nums shrink-0">
            <div><span className="text-[10px] font-sans text-subtle block">Score</span><span className="text-base font-bold text-amber-tint">{score}</span></div>
            <div><span className="text-[10px] font-sans text-subtle block">Accuracy</span><span className="text-base font-bold text-ink">{pct}%</span></div>
            <div><span className="text-[10px] font-sans text-subtle block">Streak</span><span className="text-base font-bold text-ink">{maxStreak}</span></div>
            <div><span className="text-[10px] font-sans text-subtle block">Hints</span><span className="text-base font-bold text-ink-2">{hintsUsed}</span></div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-ink-2">Round Breakdown ({correctCount}/{results.length})</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto studio-scroll pr-1">
            {results.map((r) => (
              <div key={r.round} className="p-2.5 rounded-lg border border-line-soft bg-surface text-xs flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-ink truncate">
                    #{r.round} {r.promptShort}
                  </div>
                  <div className="text-[11px] text-muted truncate">
                    Ans: <span className="text-ink-2">{r.answerLabel}</span>
                    {!r.correct && <> · Yours: {r.chosenLabel}</>}
                  </div>
                </div>
                <span className={`font-mono text-[11px] font-medium shrink-0 ${!r.correct ? 'text-rose-accent' : r.usedHint ? 'text-muted' : 'text-amber-tint'}`}>
                  {!r.correct ? 'Miss' : r.usedHint ? 'Hint' : 'Clean'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <pre className="p-3 rounded-lg border border-line-soft bg-surface font-mono text-[11px] leading-relaxed text-ink-2 overflow-x-auto whitespace-pre">
          {sharePreview}
        </pre>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button" onClick={() => copyShare('discord')}
            className="h-9 px-3.5 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center gap-1.5 transition-colors"
          >
            {copiedFmt === 'discord' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedFmt === 'discord' ? 'Copied Discord Card' : 'Share for Discord'}
          </button>
          <button
            type="button" onClick={() => copyShare('reddit')}
            className="h-9 px-3.5 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center gap-1.5 transition-colors"
          >
            {copiedFmt === 'reddit' ? <Check className="w-3.5 h-3.5 text-amber-accent" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedFmt === 'reddit' ? 'Copied Reddit Card' : 'Share for Reddit'}
          </button>
          <button
            type="button" onClick={onPlayAgain}
            className="h-9 px-3.5 text-xs font-medium rounded-lg border border-line-strong bg-surface-active text-ink hover:border-amber-mid flex items-center gap-1.5 ml-auto transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Play Again
          </button>
          <button
            type="button" onClick={onChangeDifficulty}
            className="h-9 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-line-strong transition-colors"
          >
            Change Difficulty
          </button>
        </div>
      </div>
    </div>
  );
}
