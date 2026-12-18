import { useMemo, useState } from 'react';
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
    if (opt.previewMode === 'burst') acousticEngine.playTypingBurst(sw, modsToUse);
    else acousticEngine.playAuditionCycle(sw, modsToUse);
  };

  const handleSelectOption = (opt: QuizOptionDef) => {
    setAnswers((prev) => ({ ...prev, [currentStep.key]: opt.value } as QuizAnswers));
    playOptionPreview(opt);
  };

  const handleChooseSwitchForModShowcase = (sw: SwitchProfile) => {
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
    acousticEngine.stopActiveSequences();
    setAnswers(DEFAULT_ANSWERS);
    setStepIdx(0);
    setStage('questions');
    setSelectedSwitchId(null);
    setSelectedModId(null);
    setWackySeed(0);
  };

  return (
    <div className="space-y-6 min-w-0">
      <section className="bg-surface border border-line rounded-xl studio-card p-4 sm:p-6 min-w-0">
        <div className="flex flex-col @2xl/workspace:flex-row @2xl/workspace:items-center justify-between gap-4 pb-4 border-b border-line min-w-0">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Compass className="w-5 h-5 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-ink">Switch Quiz &amp; Trivia Arena</h2>
              <p className="text-xs text-muted">
                {quizMode === 'finder' && 'Hear and inspect every option, pick your top match, and audition optimal mod recipes.'}
                {quizMode === 'switch-trivia' && 'Multiple-round random deductive switch trivia across 3 difficulties + Endless escalation.'}
                {quizMode === 'nerd-lab' && 'Advanced telemetry, calculus, FFT spectral comparisons, and shareable scorecards.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full @2xl/workspace:w-auto min-w-0 max-w-full">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl bg-canvas border border-line w-full sm:w-auto max-w-full">
              {QUIZ_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = quizMode === tab.id;
                return (
                  <button
                    key={tab.id} type="button"
                    onClick={() => { acousticEngine.stopActiveSequences(); setQuizMode(tab.id); }}
                    className={`flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      active ? 'bg-cta text-cta-ink shadow-xs' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {quizMode === 'finder' && stage === 'questions' && (
              <button type="button" onClick={() => setStage('switch-pick')} className="px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 whitespace-nowrap">
                Skip to Matches
              </button>
            )}
            {quizMode === 'finder' && (
              <button type="button" onClick={handleRestart} className="px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg border border-line-strong text-ink-3 hover:border-amber-mid hover:text-ink flex items-center gap-1.5 whitespace-nowrap">
                <RotateCcw className="w-3.5 h-3.5" /> Restart
              </button>
            )}
          </div>
        </div>

        {quizMode === 'switch-trivia' && <SwitchTriviaGame switches={switches} />}
        {quizMode === 'nerd-lab' && <NerdTriviaGame switches={switches} />}

        {quizMode === 'finder' && stage === 'questions' && (
          <QuizQuestionStage
            steps={QUIZ_STEPS} stepIdx={stepIdx} answers={answers} onSelectStep={setStepIdx}
            onSelectOption={handleSelectOption} onPlayPreview={playOptionPreview} onSeeMatches={() => setStage('switch-pick')}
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
