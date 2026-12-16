import { useMemo, useState } from 'react';
import { Check, Search, Send } from 'lucide-react';
import type { SwitchProfile } from '../types/switch';
import type { GuessCellEval, SwitchleGuess } from '../utils/switchleEngine';

interface SwitchleGuessBoardProps {
  switches: SwitchProfile[];
  poolSwitches: SwitchProfile[];
  guesses: SwitchleGuess[];
  finished: boolean;
  onSubmitGuess: (sw: SwitchProfile) => void;
}

function formatCellTag(cell: GuessCellEval): string {
  const mark = cell.match === 'exact' ? '✓' : cell.match === 'close' ? '~' : '✕';
  const arrow = cell.dir === 'higher' ? '↑' : cell.dir === 'lower' ? '↓' : '';
  return `${mark}${arrow}`;
}

function cellClasses(match: GuessCellEval['match']): string {
  if (match === 'exact') return 'border-emerald-500/50 bg-emerald-soft text-emerald-accent';
  if (match === 'close') return 'border-amber-500/50 bg-amber-soft text-amber-accent';
  return 'border-line bg-canvas text-muted';
}

export function SwitchleGuessBoard({ switches, poolSwitches, guesses, finished, onSubmitGuess }: SwitchleGuessBoardProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.switchId)), [guesses]);

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? switches : poolSwitches;
    return list.filter((s) => !guessedIds.has(s.id) && (!q || `${s.name} ${s.brand} ${s.type}`.toLowerCase().includes(q))).slice(0, 12);
  }, [query, switches, poolSwitches, guessedIds]);

  const pickedSwitch = useMemo(
    () => switches.find((s) => s.id === selectedId) || candidates[0] || null,
    [switches, selectedId, candidates]
  );

  const handleSubmit = () => {
    if (!pickedSwitch || finished) return;
    onSubmitGuess(pickedSwitch);
    setQuery('');
    setSelectedId('');
  };

  return (
    <div className="space-y-3">
      {!finished && (
        <div className="p-3 rounded-md bg-canvas border border-line space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSelectedId(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter' && pickedSwitch) { e.preventDefault(); handleSubmit(); } }}
                placeholder="Type switch name or pick below (e.g. Box Jade, Boba U4T, Oil King)..."
                className="w-full pl-8 pr-3 py-2 text-base sm:text-xs rounded border border-line-strong bg-surface text-ink placeholder:text-subtle focus:outline-none focus:border-[#F59E0B]"
              />
            </div>
            <button
              type="button"
              disabled={!pickedSwitch}
              onClick={handleSubmit}
              className="px-4 py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:opacity-90 disabled:opacity-40 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Guess ({guesses.length + 1}/6)
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 min-w-0 max-w-full">
            {candidates.map((sw) => {
              const active = pickedSwitch?.id === sw.id;
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setSelectedId(sw.id)}
                  className={`max-w-full text-left px-2.5 py-1.5 text-xs rounded border transition-colors flex items-center gap-1.5 min-w-0 ${
                    active
                      ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-amber-tint font-semibold'
                      : 'border-line bg-surface text-ink-3 hover:border-line-strong'
                  }`}
                >
                  {active && <Check className="w-3 h-3 text-amber-accent shrink-0" />}
                  <span className="break-words">{sw.name}</span>
                  <span className="font-mono text-[10px] text-muted capitalize shrink-0">{sw.type}</span>
                </button>
              );
            })}
            {candidates.length === 0 && (
              <span className="text-xs text-muted py-1">No remaining unguessed switches match "{query}".</span>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {Array.from({ length: 6 }, (_, rowIdx) => {
          const guess = guesses[rowIdx];
          if (!guess) {
            return (
              <div key={rowIdx} className="p-2.5 rounded border border-dashed border-line bg-canvas/50 flex items-center justify-between text-xs text-subtle font-mono">
                <span>Guess {rowIdx + 1}</span>
                <span>—</span>
              </div>
            );
          }
          return (
            <div key={guess.switchId} className="p-2.5 rounded border border-line bg-surface space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-ink">{rowIdx + 1}. {guess.switchName}</span>
                <span className={`font-mono text-[11px] font-semibold ${guess.isCorrect ? 'text-emerald-accent' : 'text-muted'}`}>
                  {guess.isCorrect ? 'Exact Match' : 'Clue Logged'}
                </span>
              </div>
              <div className="grid grid-cols-2 min-[420px]:grid-cols-5 gap-1.5">
                {guess.cells.map((cell) => (
                  <div key={cell.label} className={`p-1.5 rounded border text-center font-mono tabular-nums ${cellClasses(cell.match)}`}>
                    <div className="text-[10px] opacity-80">{cell.label}</div>
                    <div className="text-[11px] font-semibold capitalize truncate" title={cell.value}>
                      {cell.value} {formatCellTag(cell)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
