import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Play, XCircle } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../../data/modPresets';
import type { SwitchProfile } from '../../types/switch';
import { generateNerdTriviaQuestion, type NerdTriviaQuestion } from '../../utils/nerdTriviaGenerator';
import {
  TRIVIA_DIFFICULTIES, getEndlessTierLabel, saveTriviaBest,
  type TriviaBestRecord, type TriviaDifficulty, type TriviaRoundResult,
} from '../../utils/triviaShared';
import { NerdTriviaDataPanel } from './NerdTriviaDataPanel';
import { TriviaDifficultyMenu } from './TriviaDifficultyMenu';
import { TriviaScorecardView } from './TriviaScorecardView';

interface NerdTriviaGameProps {
  switches: SwitchProfile[];
}

export function NerdTriviaGame({ switches }: NerdTriviaGameProps) {
  const [phase, setPhase] = useState<'menu' | 'playing' | 'summary'>('menu');
  const [difficulty, setDifficulty] = useState<TriviaDifficulty>('easy');
  const [question, setQuestion] = useState<NerdTriviaQuestion | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [hintOpen, setHintOpen] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [results, setResults] = useState<TriviaRoundResult[]>([]);
  const [clearedEndless, setClearedEndless] = useState(false);
  const [bestRecord, setBestRecord] = useState<TriviaBestRecord>({ bestScore: 0, bestStreak: 0, bestRounds: 0 });
  const usedIdsRef = useRef<Set<string>>(new Set());

  const diffCfg = useMemo(() => TRIVIA_DIFFICULTIES.find((d) => d.id === difficulty)!, [difficulty]);

  const startRun = useCallback((diff: TriviaDifficulty) => {
    const cfg = TRIVIA_DIFFICULTIES.find((d) => d.id === diff)!;
    usedIdsRef.current = new Set();
    const first = generateNerdTriviaQuestion(switches, diff, 0, usedIdsRef.current);
    if (first) usedIdsRef.current.add(first.primaryAudioSwitch.id);
    setDifficulty(diff);
    setQuestion(first);
    setRoundIdx(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setHintsLeft(cfg.initialHints);
    setHintOpen(false);
    setSelectedOpt(null);
    setResults([]);
    setClearedEndless(false);
    setPhase('playing');
  }, [switches]);

  const finishRun = useCallback((finalScore: number, finalBestStreak: number, finalResults: TriviaRoundResult[], cleared: boolean) => {
    setBestRecord(saveTriviaBest('nerd-lab', difficulty, finalScore, finalBestStreak, finalResults.filter((r) => r.correct).length));
    setClearedEndless(cleared);
    setPhase('summary');
  }, [difficulty]);

  const handleSelectAnswer = (option: string) => {
    if (!question || selectedOpt !== null) return;
    setSelectedOpt(option);
    const correct = option === question.correctAnswer;
    const nextStreak = correct ? streak + 1 : 0;
    const nextMaxStreak = Math.max(maxStreak, nextStreak);
    const earned = correct ? Math.round((diffCfg.pointsPerCorrect + streak * 35 + question.tier * 25) * (hintOpen ? 0.7 : 1)) : 0;
    setScore((s) => s + earned);
    setStreak(nextStreak);
    setMaxStreak(nextMaxStreak);
    setResults((prev) => [
      ...prev,
      {
        round: roundIdx + 1,
        correct,
        usedHint: hintOpen,
        tier: question.tier,
        promptShort: question.category,
        chosenLabel: option,
        answerLabel: question.correctAnswer,
      },
    ]);
    if (correct && difficulty === 'endless' && nextStreak > 0 && nextStreak % 5 === 0) {
      setHintsLeft((h) => Math.min(4, h + 1));
    }
  };

  const handleNext = () => {
    if (!question || selectedOpt === null) return;
    if (difficulty === 'endless' && selectedOpt !== question.correctAnswer) {
      return finishRun(score, maxStreak, results, false);
    }
    const nextIdx = roundIdx + 1;
    if (diffCfg.rounds !== null && nextIdx >= diffCfg.rounds) {
      return finishRun(score, maxStreak, results, false);
    }
    const nextQ = generateNerdTriviaQuestion(switches, difficulty, nextIdx, usedIdsRef.current);
    if (!nextQ) return finishRun(score, maxStreak, results, difficulty === 'endless');
    usedIdsRef.current.add(nextQ.primaryAudioSwitch.id);
    setRoundIdx(nextIdx);
    setQuestion(nextQ);
    setHintOpen(false);
    setSelectedOpt(null);
  };

  if (phase === 'menu') {
    return (
      <TriviaDifficultyMenu
        kind="nerd-lab"
        title="Telemetry, Formulas & Acoustic Lab"
        subtitle="Solve engineering comparisons grounded strictly in visible force-travel curves, explicit formulas, spectral centroid vs f₀ fundamental readings, and separated FFT overlays."
        onStart={startRun}
      />
    );
  }

  if (phase === 'summary') {
    return (
      <TriviaScorecardView
        kind="nerd-lab" diffLabel={diffCfg.nerdLabel} score={score} results={results}
        maxStreak={maxStreak} clearedAllEndless={clearedEndless} bestRecord={bestRecord}
        onPlayAgain={() => startRun(difficulty)} onChangeDifficulty={() => setPhase('menu')}
      />
    );
  }

  if (!question) return null;
  const isAnswered = selectedOpt !== null;
  const isEndlessEnd = difficulty === 'endless' && isAnswered && selectedOpt !== question.correctAnswer;

  return (
    <div className="pt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line-soft text-xs font-mono tabular-nums">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">
            Round {roundIdx + 1}{diffCfg.rounds ? `/${diffCfg.rounds}` : ' (Endless)'}
          </span>
          <span className="text-subtle">·</span>
          <span className="text-amber-tint">{difficulty === 'endless' ? getEndlessTierLabel(question.tier, 'nerd-lab') : diffCfg.nerdLabel}</span>
          <span className="text-subtle">·</span>
          <span className="text-muted">{question.category}</span>
        </div>
        <div className="flex items-center gap-3.5">
          <span className="text-ink-2">Score <strong className="text-ink">{score}</strong></span>
          <span className="text-muted">Streak <strong className="text-ink-2">{streak}</strong></span>
          <button type="button" onClick={() => setPhase('menu')} className="text-subtle hover:text-ink transition-colors">Quit</button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <p className="text-sm font-semibold text-ink leading-snug">{question.prompt}</p>
        <button
          type="button"
          onClick={() => acousticEngine.playAuditionCycle(question.primaryAudioSwitch, DEFAULT_MOD_RACK)}
          className="h-8 px-3 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-mid flex items-center gap-1.5 shrink-0 self-start whitespace-nowrap transition-colors"
        >
          <Play className="w-3 h-3 shrink-0" fill="currentColor" /> Audition Anchor
        </button>
      </div>

      {question.formula && (
        <div className="px-3 py-2 rounded-lg border border-line-soft bg-canvas text-[11px] font-mono text-ink-2 leading-relaxed">
          <span className="text-subtle">Formula: </span>{question.formula}
        </div>
      )}

      <NerdTriviaDataPanel
        subjects={question.subjects}
        forceOverlays={question.forceOverlays}
        spectrumOverlays={question.spectrumOverlays}
        radarOverlays={question.radarOverlays}
        bandBars={question.bandBars}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        {!hintOpen ? (
          <button
            type="button"
            disabled={hintsLeft <= 0 || isAnswered}
            onClick={() => { setHintsLeft((h) => h - 1); setHintOpen(true); }}
            className="h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-line-strong disabled:opacity-40 flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" /> Hint ({hintsLeft} left)
          </button>
        ) : (
          <div className="px-3 py-2 rounded-lg border border-line-strong bg-surface-active text-xs text-ink-2 leading-relaxed">
            <strong className="text-amber-tint font-medium">Lab Hint:</strong> {question.hintText}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
        {question.options.map((opt) => {
          const isPicked = selectedOpt === opt;
          const isTrue = opt === question.correctAnswer;
          const style = !isAnswered
            ? 'border-line bg-canvas hover:border-line-strong text-ink-2 hover:text-ink'
            : isTrue
              ? 'border-amber-accent bg-amber-soft text-amber-tint'
              : isPicked
                ? 'border-rose-500/60 bg-rose-soft text-rose-accent'
                : 'border-line-soft bg-canvas/60 text-subtle opacity-75';
          return (
            <button
              key={opt}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectAnswer(opt)}
              className={`h-full p-3.5 min-h-[48px] rounded-xl border text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${style}`}
            >
              <span className="leading-snug font-mono tabular-nums">{opt}</span>
              {isAnswered && isTrue && <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-accent" aria-hidden="true" />}
              {isAnswered && isPicked && !isTrue && <XCircle className="w-4 h-4 shrink-0 text-rose-accent" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="p-3.5 rounded-xl border border-line bg-surface-active flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-ink-2 leading-relaxed">{question.explanation}</p>
          <button
            type="button" onClick={handleNext}
            className="h-9 px-4 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
          >
            {isEndlessEnd || (diffCfg.rounds !== null && roundIdx + 1 >= diffCfg.rounds) ? 'View Scorecard' : 'Next Round'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
