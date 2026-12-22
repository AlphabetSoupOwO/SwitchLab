import { ArrowLeft, ArrowRight, Check, Volume2 } from 'lucide-react';
import type { QuizOptionDef, QuizStepDef } from '../../data/quizSteps';
import type { QuizAnswers } from '../../types/switch';
import { QuizOptionVisual } from './QuizOptionVisual';

interface QuizQuestionStageProps {
  steps: QuizStepDef[];
  stepIdx: number;
  answers: QuizAnswers;
  previewingValue?: string | null;
  onSelectStep: (idx: number) => void;
  onSelectOption: (opt: QuizOptionDef) => void;
  onPlayPreview: (opt: QuizOptionDef) => void;
  onSeeMatches: () => void;
}

export function QuizQuestionStage({
  steps,
  stepIdx,
  answers,
  previewingValue = null,
  onSelectStep,
  onSelectOption,
  onPlayPreview,
  onSeeMatches,
}: QuizQuestionStageProps) {
  const currentStep = steps[stepIdx];

  return (
    <div className="pt-4 space-y-4">
      <nav aria-label="Switch Finder steps" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:grid sm:grid-cols-5 pb-0.5 sm:pb-0">
        {steps.map((st, idx) => {
          const isCurrent = idx === stepIdx;
          const isCompleted = idx < stepIdx;
          return (
            <button
              key={st.key}
              type="button"
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => onSelectStep(idx)}
              className={`px-2.5 py-2 sm:py-1.5 rounded-lg text-[11px] font-mono tabular-nums text-left border transition-colors leading-tight whitespace-nowrap shrink-0 sm:shrink flex items-center justify-between gap-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-accent/60 ${
                isCurrent
                  ? 'border-amber-accent bg-amber-soft text-amber-tint font-semibold'
                  : isCompleted
                    ? 'border-line-strong bg-surface-active text-ink-2 hover:border-amber-mid/60 hover:text-ink'
                    : 'border-line-soft bg-canvas text-subtle hover:border-amber-mid/45 hover:text-ink-2'
              }`}
            >
              <span className="truncate">{st.shortLabel}</span>
              {isCompleted && <Check className="w-3 h-3 text-amber-accent/70 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>

      <div className="space-y-0.5 pt-1">
        <h3 className="text-base sm:text-lg font-semibold text-ink">{currentStep.title}</h3>
        <p className="text-xs sm:text-sm text-muted">{currentStep.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-2 @3xl/workspace:grid-cols-3 gap-3 items-stretch">
        {currentStep.options.map((opt) => {
          const isSelected = answers[currentStep.key] === opt.value;
          const isPreviewing = previewingValue === opt.value;
          const isWarm = isSelected || isPreviewing;

          return (
            <div
              key={opt.value}
              className={`group h-full rounded-xl border transition-[transform,border-color,background-color] duration-150 ease-out hover:-translate-y-0.5 flex flex-col justify-between focus-within:border-amber-mid/70 ${
                isSelected
                  ? 'border-amber-accent bg-surface-active shadow-[0_0_18px_-8px_var(--glow-ambient)]'
                  : isPreviewing
                    ? 'border-amber-mid bg-surface-active/85 shadow-[0_0_18px_-6px_var(--glow-ambient)]'
                    : 'border-line bg-canvas hover:border-line-strong hover:bg-surface-active/35'
              }`}
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectOption(opt)}
                className="p-3.5 sm:p-4 text-left flex-1 flex flex-col justify-start gap-2.5 focus-visible:outline-none rounded-t-xl"
              >
                <div className="flex items-start justify-between gap-3 w-full">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="text-sm font-semibold text-ink flex items-center gap-1.5 leading-snug">
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-amber-accent shrink-0" aria-hidden="true" />
                      )}
                      <span className="break-words">{opt.label}</span>
                    </div>
                    <p className="text-xs text-muted leading-relaxed min-h-[2.6rem]">{opt.detail}</p>
                  </div>
                  <div className="shrink-0 pt-0.5">
                    <QuizOptionVisual
                      stepKey={currentStep.key}
                      value={opt.value}
                      active={isSelected}
                      previewing={isPreviewing}
                    />
                  </div>
                </div>
              </button>

              <div className="px-3.5 sm:px-4 py-2 border-t border-line-soft flex items-center justify-between gap-2 text-xs">
                <span className={`font-mono text-[11px] transition-colors ${isWarm ? 'text-amber-tint font-medium' : 'text-subtle group-hover:text-ink-3'}`}>
                  {isPreviewing ? 'Playing…' : isSelected ? 'Selected' : 'Select option'}
                </span>
                <button
                  type="button"
                  onClick={() => onPlayPreview(opt)}
                  className={`font-medium flex items-center gap-1 py-1 min-h-[34px] sm:min-h-0 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:text-amber-tint ${
                    isWarm
                      ? 'text-amber-tint hover:text-ink'
                      : 'text-muted group-hover:text-ink-2 hover:text-amber-tint'
                  }`}
                >
                  <Volume2
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      isWarm ? 'text-amber-accent' : 'text-subtle group-hover:text-amber-accent/80'
                    }`}
                  />
                  <span>{isPreviewing ? 'Playing' : 'Hear Preview'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line-soft">
        <button
          type="button"
          disabled={stepIdx === 0}
          onClick={() => onSelectStep(Math.max(0, stepIdx - 1))}
          className="px-3.5 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-line-strong hover:text-ink disabled:opacity-35 flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Previous
        </button>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-subtle tabular-nums">
            <span className="sm:hidden">{stepIdx + 1}/{steps.length}</span>
            <span className="hidden sm:inline">Step {stepIdx + 1} of {steps.length}</span>
          </span>
          {stepIdx < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => onSelectStep(stepIdx + 1)}
              className="px-4 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center gap-1.5 transition-colors"
            >
              Next Step <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSeeMatches}
              className="px-4 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center gap-1.5 transition-colors"
            >
              See Matches <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
