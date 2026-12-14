import { ArrowLeft, ArrowRight, Check, Volume2 } from 'lucide-react';
import type { QuizOptionDef, QuizStepDef } from '../../data/quizSteps';
import type { QuizAnswers } from '../../types/switch';
import { QuizOptionVisual } from './QuizOptionVisual';

interface QuizQuestionStageProps {
  steps: QuizStepDef[];
  stepIdx: number;
  answers: QuizAnswers;
  onSelectStep: (idx: number) => void;
  onSelectOption: (opt: QuizOptionDef) => void;
  onPlayPreview: (opt: QuizOptionDef) => void;
  onSeeMatches: () => void;
}

export function QuizQuestionStage({
  steps,
  stepIdx,
  answers,
  onSelectStep,
  onSelectOption,
  onPlayPreview,
  onSeeMatches,
}: QuizQuestionStageProps) {
  const currentStep = steps[stepIdx];

  return (
    <div className="pt-5 space-y-5">
      <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-6 gap-1.5">
        {steps.map((st, idx) => (
          <button
            key={st.key}
            type="button"
            onClick={() => onSelectStep(idx)}
            className={`px-2 sm:px-2.5 py-2 sm:py-1.5 rounded text-[11px] sm:text-xs font-mono text-left border transition-colors leading-tight ${
              idx === stepIdx
                ? 'border-amber-accent bg-[#F59E0B]/15 text-amber-tint'
                : idx < stepIdx
                  ? 'border-[#06B6D4]/40 bg-[#06B6D4]/10 text-cyan-tint'
                  : 'border-line bg-canvas text-subtle hover:text-ink-3'
            }`}
          >
            {st.shortLabel}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-ink">{currentStep.title}</h3>
        <p className="text-sm text-muted">{currentStep.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-2 @3xl/workspace:grid-cols-3 gap-3">
        {currentStep.options.map((opt) => {
          const isSelected = answers[currentStep.key] === opt.value;
          return (
            <div
              key={opt.value}
              className={`rounded-lg border transition-colors flex flex-col justify-between ${
                isSelected ? 'border-amber-accent bg-[#F59E0B]/10' : 'border-line bg-canvas hover:border-line-strong'
              }`}
            >
              <button type="button" onClick={() => onSelectOption(opt)} className="p-4 text-left flex-1 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-semibold text-ink flex items-center gap-1.5">
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-accent shrink-0" />}
                      <span>{opt.label}</span>
                    </div>
                    <p className="text-xs text-muted leading-relaxed">{opt.detail}</p>
                  </div>
                  <QuizOptionVisual stepKey={currentStep.key} value={opt.value} />
                </div>
              </button>

              <div className="px-4 py-2.5 sm:py-2 border-t border-line-soft flex items-center justify-between gap-2 text-xs">
                <span className="text-subtle font-mono">{isSelected ? 'Selected' : 'Tap card to choose'}</span>
                <button
                  type="button"
                  onClick={() => onPlayPreview(opt)}
                  className="text-cyan-accent hover:text-cyan-tint font-medium flex items-center gap-1 py-1.5 px-1 sm:py-1 sm:px-0 min-h-[36px] sm:min-h-0"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear Preview
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
        <button
          type="button"
          disabled={stepIdx === 0}
          onClick={() => onSelectStep(Math.max(0, stepIdx - 1))}
          className="px-3.5 py-2.5 sm:py-2 text-xs font-medium rounded border border-line-strong text-ink-3 disabled:opacity-35 flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Previous
        </button>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-subtle tabular-nums hidden sm:inline">
            Step {stepIdx + 1} of {steps.length}
          </span>
          {stepIdx < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => onSelectStep(stepIdx + 1)}
              className="px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#9A4108] dark:hover:bg-[#FBBF24] flex items-center gap-1.5"
            >
              Next Step <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSeeMatches}
              className="px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-md bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#155E75] dark:hover:bg-[#22D3EE] flex items-center gap-1.5"
            >
              See Matches <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
