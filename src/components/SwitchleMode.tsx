import { useMemo, useState } from 'react';
import { AudioLines, Calendar, HelpCircle, Play, Sparkles } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { SwitchProfile } from '../types/switch';
import { getLocalDateKey } from '../utils/surpriseRecipes';
import {
  evaluateSwitchleGuess, getDailySwitchleTarget, getSwitchlePool, getSwitchlePuzzleNumber,
  loadDailySwitchle, loadSwitchleStats, recordSwitchleOutcome, saveDailySwitchle,
  type SwitchleGuess, type SwitchleStats,
} from '../utils/switchleEngine';
import { SwitchleGuessBoard } from './SwitchleGuessBoard';
import { SwitchleHintsPanel } from './SwitchleHintsPanel';
import { SwitchleShareCard } from './SwitchleShareCard';

interface SwitchleModeProps {
  switches: SwitchProfile[];
  onLoadSwitchInDeck: (id: string) => void;
}

export function SwitchleMode({ switches, onLoadSwitchInDeck }: SwitchleModeProps) {
  const dateKey = getLocalDateKey();
  const puzzleNum = getSwitchlePuzzleNumber(dateKey);
  const pool = useMemo(() => getSwitchlePool(switches), [switches]);
  const dailyTarget = useMemo(() => getDailySwitchleTarget(switches, dateKey), [switches, dateKey]);

  const initialSave = useMemo(() => loadDailySwitchle(dateKey), [dateKey]);
  const [practiceTarget, setPracticeTarget] = useState<SwitchProfile | null>(null);
  const [guessIds, setGuessIds] = useState<string[]>(() => initialSave?.guesses || []);
  const [revealedHints, setRevealedHints] = useState<number>(() => initialSave?.revealedHints ?? 0);
  const [stats, setStats] = useState<SwitchleStats>(() => loadSwitchleStats());

  const target = practiceTarget || dailyTarget;
  const isPractice = practiceTarget !== null;

  const guesses: SwitchleGuess[] = useMemo(
    () =>
      guessIds
        .map((id) => switches.find((s) => s.id === id))
        .filter((sw): sw is SwitchProfile => Boolean(sw))
        .map((sw) => evaluateSwitchleGuess(sw, target)),
    [guessIds, switches, target]
  );

  const won = guesses.some((g) => g.isCorrect);
  const lost = !won && guesses.length >= 6;
  const finished = won || lost;

  const persistDaily = (nextIds: string[], nextHints: number, nextWon: boolean, nextLost: boolean) => {
    if (isPractice) return;
    const status = nextWon ? 'won' : nextLost ? 'lost' : 'playing';
    saveDailySwitchle({ dateKey, targetId: dailyTarget.id, guesses: nextIds, revealedHints: nextHints, status });
    if (nextWon || nextLost) setStats(recordSwitchleOutcome(nextWon, dateKey));
  };

  const handleSubmitGuess = (sw: SwitchProfile) => {
    if (finished || guessIds.includes(sw.id)) return;
    const nextIds = [...guessIds, sw.id];
    const isHit = sw.id === target.id;
    const nextHints = isHit ? revealedHints : Math.min(5, Math.max(revealedHints + 1, nextIds.length));
    setGuessIds(nextIds);
    setRevealedHints(nextHints);
    persistDaily(nextIds, nextHints, isHit, !isHit && nextIds.length >= 6);
  };

  const handleRevealHint = () => {
    if (finished) return;
    const nextHints = Math.min(5, revealedHints + 1);
    setRevealedHints(nextHints);
    persistDaily(guessIds, nextHints, false, false);
  };

  const startPractice = () => {
    const others = pool.filter((s) => s.id !== target.id);
    const pick = others[Math.floor(Math.random() * others.length)] || dailyTarget;
    setPracticeTarget(pick);
    setGuessIds([]);
    setRevealedHints(0);
    acousticEngine.playAuditionCycle(pick, DEFAULT_MOD_RACK, pick.providers[0]);
  };

  const returnToDaily = () => {
    const saved = loadDailySwitchle(dateKey);
    setPracticeTarget(null);
    setGuessIds(saved?.guesses || []);
    setRevealedHints(saved?.revealedHints ?? 0);
  };

  return (
    <div className="space-y-4 min-w-0 max-w-full">
      <div className="p-3.5 rounded-xl bg-canvas border border-line flex flex-col @4xl/workspace:flex-row @4xl/workspace:items-center justify-between gap-3 min-w-0 max-w-full">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <HelpCircle className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-xs font-bold text-ink">
              <span>{isPractice ? 'Switchle · Practice Round' : `Switchle #${puzzleNum} · Daily Mystery Switch`}</span>
              <span className="font-mono font-normal text-muted">· {dateKey}</span>
            </div>
            <p className="text-[11px] text-muted break-words">
              Listen to the mystery single keystroke + typing burst, then identify the switch in 6 guesses using progressive clues.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          <button
            type="button"
            onClick={() => acousticEngine.playAuditionCycle(target, DEFAULT_MOD_RACK, target.providers[0])}
            className="flex-1 sm:flex-none justify-center px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 shrink-0" fill="currentColor" /> Single Keystroke
          </button>
          <button
            type="button"
            onClick={() => acousticEngine.playTypingBurst(target, DEFAULT_MOD_RACK, target.providers[0])}
            className="flex-1 sm:flex-none justify-center px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg border border-line-strong bg-surface text-ink-2 hover:border-amber-mid flex items-center gap-1.5 whitespace-nowrap"
          >
            <AudioLines className="w-3.5 h-3.5 text-amber-accent shrink-0" /> Typing Burst
          </button>
          {isPractice ? (
            <button
              type="button"
              onClick={returnToDaily}
              className="flex-1 sm:flex-none justify-center px-2.5 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink flex items-center gap-1.5 whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-accent shrink-0" /> Back to Daily
            </button>
          ) : (
            <button
              type="button"
              onClick={startPractice}
              className="flex-1 sm:flex-none justify-center px-2.5 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-accent shrink-0" /> Practice
            </button>
          )}
        </div>
      </div>

      {finished && (
        <SwitchleShareCard
          puzzleNum={puzzleNum} target={target} guesses={guesses} won={won}
          hintsUsed={revealedHints} isPractice={isPractice} stats={stats}
          onAuditionTarget={() => onLoadSwitchInDeck(target.id)} onStartPractice={startPractice}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7">
          <SwitchleGuessBoard
            switches={switches} poolSwitches={pool} guesses={guesses} finished={finished} onSubmitGuess={handleSubmitGuess}
          />
        </div>
        <div className="lg:col-span-5">
          <SwitchleHintsPanel target={target} revealedHints={revealedHints} finished={finished} onRevealNextHint={handleRevealHint} />
        </div>
      </div>
    </div>
  );
}
