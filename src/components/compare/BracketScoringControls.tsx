import { AlertTriangle, Check, Trophy } from 'lucide-react';
import type { BracketScoringMode, ScoreCriteria } from '../../types/bracket';
import { clampCriteria, DEFAULT_SCORE_CRITERIA, getCriteriaTotal, getSeriesTargetWins } from '../../utils/bracketScoring';

interface CardPointsEditorProps {
  criteria?: ScoreCriteria;
  onChange: (next: ScoreCriteria) => void;
}

export function CardPointsEditor({ criteria, onChange }: CardPointsEditorProps) {
  const c = criteria || DEFAULT_SCORE_CRITERIA;
  const total = getCriteriaTotal(c);
  const rows: Array<{ key: keyof ScoreCriteria; label: string }> = [
    { key: 'sound', label: 'Sound' },
    { key: 'feel', label: 'Feel' },
    { key: 'return', label: 'Return' },
  ];

  return (
    <div className="p-2.5 rounded-lg bg-surface border border-line-soft space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted font-medium">Match Score</span>
        <span className="font-mono font-bold text-amber-accent tabular-nums">{total} / 30</span>
      </div>
      <div className="space-y-1.5">
        {rows.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2 text-[11px]">
            <span className="w-11 text-muted shrink-0">{label}</span>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={c[key]}
              onChange={(e) => onChange(clampCriteria({ ...c, [key]: Number(e.target.value) }))}
              className="studio-slider flex-1 min-w-0"
            />
            <span className="w-5 text-right font-mono text-ink tabular-nums shrink-0">{c[key]}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

interface CardSeriesBarProps {
  scoringMode: BracketScoringMode;
  wins: number;
  clinched: boolean;
  onWinRound: () => void;
}

export function CardSeriesBar({ scoringMode, wins, clinched, onWinRound }: CardSeriesBarProps) {
  const target = getSeriesTargetWins(scoringMode);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted">Series ({scoringMode === 'bo3' ? 'Bo3' : 'Bo5'} · First to {target})</span>
        <div className="flex items-center gap-1" aria-label={`${wins} of ${target} wins`}>
          {Array.from({ length: target }, (_, i) => (
            <span
              key={i}
              className={`w-2.5 h-2.5 rounded-full border ${
                i < wins ? 'bg-amber-accent border-amber-accent' : 'bg-canvas border-line-strong'
              }`}
            />
          ))}
        </div>
      </div>

      {clinched ? (
        <div className="w-full py-2 px-3 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint flex items-center justify-center gap-1.5">
          <Check className="w-3.5 h-3.5" />
          Qualified
        </div>
      ) : (
        <button
          type="button"
          onClick={onWinRound}
          className="w-full py-2.5 sm:py-2 px-3 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5 transition-colors"
        >
          <Trophy className="w-3.5 h-3.5 shrink-0" />
          Win Round (+1)
        </button>
      )}
    </div>
  );
}

interface PointsCommitBarProps {
  hasTie: boolean;
  tiedLabels: Array<{ entryId: string; label: string; total: number }>;
  advancersCount: number;
  autoWinnerCount: number;
  onCommit: () => void;
  onBreakTie: (entryId: string) => void;
}

export function PointsCommitBar({
  hasTie, tiedLabels, advancersCount, autoWinnerCount, onCommit, onBreakTie,
}: PointsCommitBarProps) {
  const neededFromTie = Math.max(1, advancersCount - autoWinnerCount);
  if (hasTie) {
    return (
      <div className="p-3 rounded-lg border border-amber-mid bg-amber-soft/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex items-start sm:items-center gap-2 text-amber-tint">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
          <span>
            Cutoff tie ({tiedLabels[0]?.total ?? 0}/30). Pick {neededFromTie === 1 ? 'a winner' : `${neededFromTie} winners`} to advance:
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tiedLabels.map((t) => (
            <button
              key={t.entryId}
              type="button"
              onClick={() => onBreakTie(t.entryId)}
              className="px-3 py-1.5 rounded-lg bg-cta text-cta-ink hover:bg-cta-hover text-xs font-semibold whitespace-nowrap"
            >
              Advance {t.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onCommit}
        className="w-full sm:w-auto px-4 py-2.5 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5"
      >
        <Trophy className="w-3.5 h-3.5" />
        Lock Scores &amp; Advance Top {advancersCount}
      </button>
    </div>
  );
}
