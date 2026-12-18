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
    <div className="pt-5 space-y-5">
      <div className="space-y-1">
        <h3 className="text-base font-bold text-ink">{title}</h3>
        <p className="text-xs text-muted max-w-2xl leading-relaxed">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
              className={`p-4 rounded-xl border text-left transition-colors flex flex-col justify-between gap-3 ${
                isEndless
                  ? 'border-amber-mid bg-amber-soft/45 hover:border-amber-accent'
                  : 'border-line bg-canvas hover:border-amber-mid'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-bold ${isEndless ? 'text-amber-accent' : 'text-ink'}`}>{label}</span>
                  {isEndless && <Flame className="w-4 h-4 text-amber-accent shrink-0" />}
                </div>
                <p className="text-xs text-muted leading-snug">{desc}</p>
              </div>

              <div className="pt-2.5 border-t border-line-soft flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                <span className="text-subtle flex items-center gap-1">
                  <Trophy className="w-3 h-3 text-amber-accent" />
                  {best.bestScore > 0 ? `${best.bestScore} pts` : 'No record'}
                </span>
                <span className="font-semibold text-amber-accent flex items-center gap-1">
                  Start <Play className="w-3 h-3" fill="currentColor" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
