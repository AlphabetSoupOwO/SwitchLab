import { Flame, Play, Trophy } from 'lucide-react';
import {
  TRIVIA_DIFFICULTIES, loadTriviaBest, type TriviaDifficulty, type TriviaQuizKind,
} from '../../utils/triviaShared';

interface TriviaDifficultyMenuProps {
  kind: TriviaQuizKind;
  title: string;
  subtitle: string;
  onStart: (difficulty: TriviaDifficulty) => void;
}

export function TriviaDifficultyMenu({ kind, title, subtitle, onStart }: TriviaDifficultyMenuProps) {
  return (
    <div className="pt-4 space-y-4">
      <div className="space-y-0.5">
        <h3 className="text-sm sm:text-base font-semibold text-ink">{title}</h3>
        <p className="text-xs text-muted max-w-2xl leading-relaxed">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
        {TRIVIA_DIFFICULTIES.map((diff) => {
          const isEndless = diff.id === 'endless';
          const label = kind === 'nerd-lab' ? diff.nerdLabel : diff.label;
          const desc = kind === 'nerd-lab' ? diff.nerdDescription : diff.description;
          const best = loadTriviaBest(kind, diff.id);
          return (
            <button
              key={diff.id}
              type="button"
              onClick={() => onStart(diff.id)}
              className={`h-full p-4 rounded-xl border text-left transition-colors flex flex-col justify-between gap-3 ${
                isEndless
                  ? 'border-line-strong bg-surface-active hover:border-amber-accent'
                  : 'border-line bg-canvas hover:border-line-strong'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{label}</span>
                  {isEndless && <Flame className="w-3.5 h-3.5 text-amber-accent shrink-0" aria-hidden="true" />}
                </div>
                <p className="text-xs text-muted leading-snug">{desc}</p>
              </div>

              <div className="pt-2.5 border-t border-line-soft flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                <span className="text-subtle flex items-center gap-1">
                  <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {best.bestScore > 0 ? `${best.bestScore} pts` : 'No record'}
                </span>
                <span className={`font-semibold flex items-center gap-1 ${isEndless ? 'text-amber-tint' : 'text-ink-2'}`}>
                  Start <Play className="w-3 h-3 shrink-0" fill="currentColor" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
