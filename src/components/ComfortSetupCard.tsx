import { useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';
import { FAMILIAR_BASELINES } from '../data/baselineProfiles';
import { EXPERIENCE_PRESETS } from '../data/comfortPresets';
import type { BaselineId, ComplexityLevel } from '../types/switch';
import { ComfortStepTwoPanel } from './ComfortStepTwoPanel';

export interface ComfortSetupResult {
  complexity: ComplexityLevel;
  showVisualizers: boolean;
  showModRack: boolean;
}

interface ComfortSetupCardProps {
  isCalibrated: boolean;
  currentComplexity: ComplexityLevel;
  currentShowVisualizers: boolean;
  currentShowModRack: boolean;
  baselineId: BaselineId;
  onChangeBaseline: (id: BaselineId) => void;
  onApplySetup: (setup: ComfortSetupResult, navigateTo?: 'repository' | 'quiz') => void;
  onReopenSetup: () => void;
}

export function ComfortSetupCard({
  isCalibrated, currentComplexity, currentShowVisualizers, currentShowModRack,
  baselineId, onChangeBaseline, onApplySetup, onReopenSetup,
}: ComfortSetupCardProps) {
  const [selectedLevel, setSelectedLevel] = useState<ComplexityLevel>(currentComplexity);
  const [visualizers, setVisualizers] = useState<boolean>(currentShowVisualizers);
  const [modRack, setModRack] = useState<boolean>(currentShowModRack);
  const [step, setStep] = useState<1 | 2>(1);

  if (isCalibrated) {
    const label = EXPERIENCE_PRESETS.find((p) => p.id === currentComplexity)?.title || 'Normal';
    return (
      <div className="bg-surface border border-line rounded-lg px-3.5 sm:px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 text-xs studio-card">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
          <Check className="w-4 h-4 text-emerald-accent shrink-0" />
          <span>Mode: <strong className="text-ink font-medium">{label}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Stem Visuals: {currentShowVisualizers ? 'On' : 'Off'}</span>
          <span aria-hidden="true">·</span>
          <span>Modulator: {currentShowModRack ? 'On' : 'Hidden'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <label className="flex items-center gap-1.5 text-muted flex-1 sm:flex-initial min-w-0">
            <span className="shrink-0">Baseline:</span>
            <select
              value={baselineId}
              onChange={(e) => onChangeBaseline(e.target.value as BaselineId)}
              className="flex-1 sm:flex-initial min-w-0 px-2 py-1.5 sm:py-1 text-base sm:text-xs bg-canvas border border-line-strong rounded text-ink focus:outline-none focus:border-[#0891B2]"
            >
              <option value="none">None selected</option>
              {FAMILIAR_BASELINES.map((b) => <option key={b.id} value={b.id}>{b.shortName}</option>)}
            </select>
          </label>
          <button
            type="button"
            onClick={() => { setStep(1); onReopenSetup(); }}
            className="text-xs font-medium text-amber-accent hover:opacity-80 transition-colors whitespace-nowrap py-1"
          >
            Adjust studio setup
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className="bg-surface border border-[#D97706]/35 dark:border-[#F59E0B]/40 rounded-lg p-4 sm:p-5 space-y-4 studio-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
        <div className="flex items-start gap-3">
          <SlidersHorizontal className="w-5 h-5 text-amber-accent shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-ink">Quick Setup: Comfort Level &amp; Familiar Baseline</h2>
            <p className="text-xs text-muted mt-0.5">We auto-configure visualizers and sliders—and optionally compare everything against your current keyboard.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onApplySetup({ complexity: 'simple', showVisualizers: true, showModRack: false })}
          className="text-xs text-muted hover:text-ink self-start sm:self-auto whitespace-nowrap py-1"
        >
          Skip (Keep Simple)
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-3 py-2.5 rounded-md bg-canvas border border-line text-xs">
        <span className="text-ink-3">What keyboard do you currently type on? <span className="text-subtle">(Optional beginner translator)</span></span>
        <select
          aria-label="Current familiar keyboard"
          value={baselineId}
          onChange={(e) => onChangeBaseline(e.target.value as BaselineId)}
          className="w-full sm:w-auto max-w-full min-w-0 px-2.5 py-2 sm:py-1 text-base sm:text-xs bg-surface border border-line-strong rounded text-ink focus:outline-none focus:border-[#06B6D4]"
        >
          <option value="none">No baseline yet</option>
          {FAMILIAR_BASELINES.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      {step === 1 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
          {EXPERIENCE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSelectedLevel(preset.id);
                setVisualizers(preset.autoVisualizers);
                setModRack(preset.autoModRack);
                setStep(2);
              }}
              className={`text-left p-4 rounded-lg border transition-colors flex flex-col justify-between gap-2.5 ${
                selectedLevel === preset.id ? 'border-[#F59E0B] bg-[#F59E0B]/10' : 'border-line bg-canvas hover:border-line-strong'
              }`}
            >
              <div className="space-y-1">
                <div className="text-sm font-semibold text-ink">{preset.title}</div>
                <p className="text-xs text-muted leading-relaxed">{preset.subtitle}</p>
              </div>
              <div className="pt-2 border-t border-line text-[11px] font-mono text-cyan-accent">{preset.summary}</div>
            </button>
          ))}
        </div>
      ) : (
        <ComfortStepTwoPanel
          selectedLevel={selectedLevel} visualizers={visualizers} modRack={modRack}
          onChangeLevel={setSelectedLevel} onChangeVisualizers={setVisualizers} onChangeModRack={setModRack}
          onBack={() => setStep(1)} onApplySetup={onApplySetup}
        />
      )}
    </section>
  );
}
