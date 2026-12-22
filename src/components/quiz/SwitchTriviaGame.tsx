import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import type { SwitchProfile } from '../../types/switch';
import type { TriviaAudioClip } from '../../utils/switchTriviaAudio';
import { generateSwitchTriviaQuestion, type SwitchTriviaQuestion } from '../../utils/switchTriviaGenerator';
import {
  TRIVIA_DIFFICULTIES, getEndlessTierLabel, saveTriviaBest,
  type TriviaBestRecord, type TriviaDifficulty, type TriviaRoundResult,
} from '../../utils/triviaShared';
import { SwitchTriviaQuestionCard } from './SwitchTriviaQuestionCard';
import { TriviaDifficultyMenu } from './TriviaDifficultyMenu';
import { TriviaScorecardView } from './TriviaScorecardView';

interface SwitchTriviaGameProps {
  switches: SwitchProfile[];
}

export function SwitchTriviaGame({ switches }: SwitchTriviaGameProps) {
  const [phase, setPhase] = useState<'menu' | 'playing' | 'summary'>('menu');
  const [difficulty, setDifficulty] = useState<TriviaDifficulty>('easy');
  const [question, setQuestion] = useState<SwitchTriviaQuestion | null>(null);
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [hintOpen, setHintOpen] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const [results, setResults] = useState<TriviaRoundResult[]>([]);
  const [clearedEndless, setClearedEndless] = useState(false);
  const [bestRecord, setBestRecord] = useState<TriviaBestRecord>({ bestScore: 0, bestStreak: 0, bestRounds: 0 });
  const usedIdsRef = useRef<Set<string>>(new Set());
  const clipTimerRef = useRef<number | null>(null);

  const diffCfg = useMemo(() => TRIVIA_DIFFICULTIES.find((d) => d.id === difficulty)!, [difficulty]);

  useEffect(() => () => { if (clipTimerRef.current) window.clearTimeout(clipTimerRef.current); }, []);

  const markQuestionUsed = (q: SwitchTriviaQuestion | null) => {
    if (!q) return;
    usedIdsRef.current.add(q.id);
    if (!q.archetype.startsWith('Modding') && !q.archetype.startsWith('Blind-Test') && q.audioClips[0]?.sw.id) {
      usedIdsRef.current.add(q.audioClips[0].sw.id);
    }
  };

  const startRun = useCallback((diff: TriviaDifficulty) => {
    const cfg = TRIVIA_DIFFICULTIES.find((d) => d.id === diff)!;
    usedIdsRef.current = new Set();
    const first = generateSwitchTriviaQuestion(switches, diff, 0, usedIdsRef.current);
    markQuestionUsed(first);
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
    setBestRecord(saveTriviaBest('switch-trivia', difficulty, finalScore, finalBestStreak, finalResults.filter((r) => r.correct).length));
    setClearedEndless(cleared);
    setPhase('summary');
  }, [difficulty]);

  const handlePlayClip = (clip: TriviaAudioClip, mode: 'key' | 'burst') => {
    setPlayingClipId(clip.id);
    if (clipTimerRef.current) window.clearTimeout(clipTimerRef.current);
    if (mode === 'burst') acousticEngine.playTypingBurst(clip.sw, clip.mods, clip.sw.providers[0]);
    else acousticEngine.playAuditionCycle(clip.sw, clip.mods, clip.sw.providers[0], clip.keyRole || 'alpha');
    clipTimerRef.current = window.setTimeout(() => setPlayingClipId(null), mode === 'burst' ? 1050 : 280);
  };

  const handleSelectAnswer = (option: string) => {
    if (!question || selectedOpt !== null) return;
    setSelectedOpt(option);
    const correct = option === question.correctAnswer;
    const nextStreak = correct ? streak + 1 : 0;
    const nextMaxStreak = Math.max(maxStreak, nextStreak);
    const earned = correct ? Math.round((diffCfg.pointsPerCorrect + streak * 25 + question.tier * 20) * (hintOpen ? 0.7 : 1)) : 0;
    setScore((s) => s + earned);
    setStreak(nextStreak);
    setMaxStreak(nextMaxStreak);
    setResults((prev) => [
      ...prev,
      { round: roundIdx + 1, correct, usedHint: hintOpen, tier: question.tier, promptShort: question.archetype, chosenLabel: option, answerLabel: question.correctAnswer },
    ]);
    if (correct && difficulty === 'endless' && nextStreak > 0 && nextStreak % 5 === 0) setHintsLeft((h) => Math.min(4, h + 1));
  };

  const handleNext = () => {
    if (!question || selectedOpt === null) return;
    if (difficulty === 'endless' && selectedOpt !== question.correctAnswer) return finishRun(score, maxStreak, results, false);
    const nextIdx = roundIdx + 1;
    if (diffCfg.rounds !== null && nextIdx >= diffCfg.rounds) return finishRun(score, maxStreak, results, false);
    const nextQ = generateSwitchTriviaQuestion(switches, difficulty, nextIdx, usedIdsRef.current);
    if (!nextQ) return finishRun(score, maxStreak, results, difficulty === 'endless');
    markQuestionUsed(nextQ);
    setRoundIdx(nextIdx);
    setQuestion(nextQ);
    setHintOpen(false);
    setSelectedOpt(null);
  };

  if (phase === 'menu') {
    return (
      <TriviaDifficultyMenu
        kind="switch-trivia"
        title="Ear Checks & Modding Trade-Offs"
        subtitle="Test your ear on lubed vs dry strokes, stabilizer rattle, and thock/clack showdowns alongside housing/plate pairings, lube/film caveats, stem-pole geometry, and blind-test traps."
        onStart={startRun}
      />
    );
  }
  if (phase === 'summary') {
    return (
      <TriviaScorecardView
        kind="switch-trivia" diffLabel={diffCfg.label} score={score} results={results}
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
          <span className="font-semibold text-ink">Round {roundIdx + 1}{diffCfg.rounds ? `/${diffCfg.rounds}` : ' (Endless)'}</span>
          <span className="text-subtle">·</span>
          <span className="text-amber-tint">{difficulty === 'endless' ? getEndlessTierLabel(question.tier, 'switch-trivia') : diffCfg.label}</span>
          <span className="text-subtle">·</span>
          <span className="text-muted">{question.archetype}</span>
        </div>
        <div className="flex items-center gap-3.5">
          <span className="text-ink-2">Score <strong className="text-ink">{score}</strong></span>
          <span className="text-muted">Streak <strong className="text-ink-2">{streak}</strong></span>
          <button type="button" onClick={() => setPhase('menu')} className="text-subtle hover:text-ink transition-colors">Quit</button>
        </div>
      </div>

      <SwitchTriviaQuestionCard
        question={question} playingClipId={playingClipId} hintsLeft={hintsLeft} hintOpen={hintOpen}
        isAnswered={isAnswered} onPlayClip={handlePlayClip}
        onUseHint={() => { setHintsLeft((h) => h - 1); setHintOpen(true); }}
      />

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
              <span className="leading-snug">{opt}</span>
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
