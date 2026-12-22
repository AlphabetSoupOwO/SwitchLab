import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Cpu, HelpCircle, RotateCcw } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import { DEFAULT_ANSWERS, QUIZ_STEPS, type QuizOptionDef } from '../data/quizSteps';
import { DEFAULT_MOD_RACK } from '../data/switches';
import type { ModRackState, ModShowcaseOption, QuizAnswers, SwitchProfile } from '../types/switch';
import { buildSwitchModShowcases, computeQuizRecommendations } from '../utils/quizScoring';
import { NerdTriviaGame } from './quiz/NerdTriviaGame';
import { QuizMatchPickStage } from './quiz/QuizMatchPickStage';
import { QuizModShowcaseStage } from './quiz/QuizModShowcaseStage';
import { QuizQuestionStage } from './quiz/QuizQuestionStage';
import { SwitchTriviaGame } from './quiz/SwitchTriviaGame';

export type QuizSectionMode = 'finder' | 'switch-trivia' | 'nerd-lab';

interface FindYourSwitchQuizProps {
  switches: SwitchProfile[];
  onAudition: (sw: SwitchProfile) => void;
  onTypingBurst?: (sw: SwitchProfile) => void;
  onApplySwitchAndMods: (
    sw: SwitchProfile,
    suggestedMods?: Partial<ModRackState>,
    options?: { targetTab?: 'repository' | 'playground'; savePresetName?: string }
  ) => void;
  onCompareTopTwo: (swA: SwitchProfile, swB: SwitchProfile) => void;
}

const QUIZ_TABS: Array<{ id: QuizSectionMode; label: string; icon: typeof Compass }> = [
  { id: 'finder', label: 'Switch Finder', icon: Compass },
  { id: 'switch-trivia', label: 'Switch Trivia', icon: HelpCircle },
  { id: 'nerd-lab', label: 'Pure Nerds Lab', icon: Cpu },
];

export function FindYourSwitchQuiz({
  switches, onAudition, onTypingBurst, onApplySwitchAndMods, onCompareTopTwo,
}: FindYourSwitchQuizProps) {
  const [quizMode, setQuizMode] = useState<QuizSectionMode>('finder');
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>(DEFAULT_ANSWERS);
  const [stage, setStage] = useState<'questions' | 'switch-pick' | 'mod-showcase'>('questions');
  const [selectedSwitchId, setSelectedSwitchId] = useState<string | null>(null);
  const [selectedModId, setSelectedModId] = useState<string | null>(null);
  const [wackySeed, setWackySeed] = useState(0);
  const [previewingKey, setPreviewingKey] = useState<string | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  const clearPreviewState = () => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    setPreviewingKey(null);
  };

  useEffect(() => () => clearPreviewState(), []);

  const recs = useMemo(() => computeQuizRecommendations(switches, answers, wackySeed), [switches, answers, wackySeed]);
  const currentStep = QUIZ_STEPS[stepIdx];
  const chosenSwitch = useMemo(
    () => switches.find((s) => s.id === selectedSwitchId) || recs.bestMatches[0]?.switchProfile || switches[0],
    [switches, selectedSwitchId, recs.bestMatches]
  );
  const modShowcases = useMemo(() => buildSwitchModShowcases(chosenSwitch, answers), [chosenSwitch, answers]);
  const activeModShowcase: ModShowcaseOption = useMemo(
    () => (selectedModId && modShowcases.find((m) => m.id === selectedModId)) || modShowcases.find((m) => m.recommendedForGoal) || modShowcases[0],
    [modShowcases, selectedModId]
  );

  const playOptionPreview = (opt: QuizOptionDef) => {
    const sw = switches.find((s) => s.id === opt.previewSwitchId) || switches[0];
    const modsToUse: ModRackState = opt.previewMods ? { ...DEFAULT_MOD_RACK, ...opt.previewMods } : DEFAULT_MOD_RACK;
    clearPreviewState();
    setPreviewingKey(`${currentStep.key}:${opt.value}`);
    const isBurst = opt.previewMode === 'burst';
    if (isBurst) acousticEngine.playTypingBurst(sw, modsToUse);
    else acousticEngine.playAuditionCycle(sw, modsToUse);
    previewTimerRef.current = window.setTimeout(() => {
      previewTimerRef.current = null;
      setPreviewingKey(null);
    }, isBurst ? 1050 : 400);
  };

  const handleSelectOption = (opt: QuizOptionDef) => {
    setAnswers((prev) => ({ ...prev, [currentStep.key]: opt.value } as QuizAnswers));
    playOptionPreview(opt);
  };

  const handleChooseSwitchForModShowcase = (sw: SwitchProfile) => {
    clearPreviewState();
    setSelectedSwitchId(sw.id);
    const best = buildSwitchModShowcases(sw, answers).find((m) => m.recommendedForGoal) || modShowcases[0];
    setSelectedModId(best.id);
    setStage('mod-showcase');
    acousticEngine.playTypingBurst(sw, best.mods);
  };

  const handleAuditionShowcase = (showcase: ModShowcaseOption, mode: 'key' | 'burst') => {
    setSelectedModId(showcase.id);
    if (mode === 'burst') acousticEngine.playTypingBurst(chosenSwitch, showcase.mods);
    else acousticEngine.playAuditionCycle(chosenSwitch, showcase.mods);
  };

  const handleRestart = () => {
    clearPreviewState();
    acousticEngine.stopActiveSequences();
    setAnswers(DEFAULT_ANSWERS);
    setStepIdx(0);
    setStage('questions');
    setSelectedSwitchId(null);
    setSelectedModId(null);
    setWackySeed(0);
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-col @2xl/workspace:flex-row @2xl/workspace:items-center justify-between gap-2.5 min-w-0">
        <div
          role="tablist"
          aria-label="Quiz and trivia mode"
          className="inline-flex flex-wrap sm:flex-nowrap p-1 rounded-xl border border-line bg-surface gap-1 w-full sm:w-auto max-w-full"
        >
          {QUIZ_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = quizMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { clearPreviewState(); acousticEngine.stopActiveSequences(); setQuizMode(tab.id); }}
                className={`flex-1 sm:flex-none justify-center px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-amber-soft border border-amber-mid text-amber-tint font-semibold'
                    : 'border border-transparent text-muted font-medium hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {quizMode === 'finder' && stage === 'questions' && (
            <button
              type="button"
              onClick={() => { clearPreviewState(); setStage('switch-pick'); }}
              className="h-9 sm:h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink whitespace-nowrap transition-colors"
            >
              Skip to Matches
            </button>
          )}
          {quizMode === 'finder' && (
            <button
              type="button"
              onClick={handleRestart}
              className="h-9 sm:h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:border-line-strong hover:text-ink flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" /> Restart
            </button>
          )}
        </div>
      </div>

      <section className="bg-surface border border-line rounded-xl studio-card p-4 sm:p-5 min-w-0">
        <div className="pb-3.5 border-b border-line-soft space-y-0.5 min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-ink">
            {quizMode === 'finder' && 'Switch Finder'}
            {quizMode === 'switch-trivia' && 'Switch Trivia'}
            {quizMode === 'nerd-lab' && 'Pure Nerds Lab'}
          </h2>
          <p className="text-xs text-muted">
            {quizMode === 'finder' && 'Hear and inspect every option, pick your top match, and audition optimal mod recipes.'}
            {quizMode === 'switch-trivia' && 'Blind ear checks and practical modding trade-offs across 3 difficulties plus Endless.'}
            {quizMode === 'nerd-lab' && 'Calculation-driven telemetry, visible formulas, FFT spectra, and multi-switch curve overlays.'}
          </p>
        </div>

        {quizMode === 'switch-trivia' && <SwitchTriviaGame switches={switches} />}
        {quizMode === 'nerd-lab' && <NerdTriviaGame switches={switches} />}

        {quizMode === 'finder' && stage === 'questions' && (
          <QuizQuestionStage
            steps={QUIZ_STEPS}
            stepIdx={stepIdx}
            answers={answers}
            previewingValue={previewingKey?.startsWith(`${currentStep.key}:`) ? previewingKey.slice(currentStep.key.length + 1) : null}
            onSelectStep={(idx) => { clearPreviewState(); setStepIdx(idx); }}
            onSelectOption={handleSelectOption}
            onPlayPreview={playOptionPreview}
            onSeeMatches={() => { clearPreviewState(); setStage('switch-pick'); }}
          />
        )}
        {quizMode === 'finder' && stage === 'switch-pick' && (
          <QuizMatchPickStage
            totalSwitches={switches.length} answers={answers}
            topThree={recs.bestMatches} valuePicks={recs.valuePicks} wackyPicks={recs.wackyPicks}
            onEditAnswers={() => setStage('questions')} onCompareTopTwo={onCompareTopTwo}
            onAudition={onAudition} onTypingBurst={onTypingBurst} onSelectSwitch={handleChooseSwitchForModShowcase}
            onRerollWacky={() => setWackySeed((n) => n + 1)}
          />
        )}
        {quizMode === 'finder' && stage === 'mod-showcase' && (
          <QuizModShowcaseStage
            chosenSwitch={chosenSwitch} modShowcases={modShowcases} activeModShowcase={activeModShowcase}
            onChangeSwitch={() => setStage('switch-pick')} onAuditionShowcase={handleAuditionShowcase} onApplySwitchAndMods={onApplySwitchAndMods}
          />
        )}
      </section>
    </div>
  );
}
