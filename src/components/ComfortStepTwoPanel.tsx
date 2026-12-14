import { ArrowRight } from 'lucide-react';
import type { ComplexityLevel } from '../types/switch';
import type { ComfortSetupResult } from './ComfortSetupCard';

interface ComfortStepTwoPanelProps {
  selectedLevel: ComplexityLevel;
  visualizers: boolean;
  modRack: boolean;
  onChangeLevel: (lvl: ComplexityLevel) => void;
  onChangeVisualizers: (val: boolean) => void;
  onChangeModRack: (val: boolean) => void;
  onBack: () => void;
  onApplySetup: (setup: ComfortSetupResult, navigateTo?: 'repository' | 'quiz') => void;
}

export function ComfortStepTwoPanel({
  selectedLevel,
  visualizers,
  modRack,
  onChangeLevel,
  onChangeVisualizers,
  onChangeModRack,
  onBack,
  onApplySetup,
}: ComfortStepTwoPanelProps) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg bg-canvas border border-line space-y-2">
          <div className="text-xs text-muted">Detail &amp; Specs Level</div>
          <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 rounded bg-surface border border-line">
            {(['simple', 'standard', 'pro', 'advanced'] as ComplexityLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => onChangeLevel(lvl)}
                className={`flex-1 py-1 px-1.5 text-xs rounded capitalize transition-colors whitespace-nowrap ${
                  selectedLevel === lvl
                    ? lvl === 'advanced'
                      ? 'bg-panel text-cyan-accent font-medium border border-[#06B6D4]/50'
                      : 'bg-panel text-amber-accent font-medium border border-[#F59E0B]/40'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {lvl === 'standard' ? 'Normal' : lvl === 'pro' ? 'Studio' : lvl}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-subtle">Controls how many switch specs and graphs appear by default.</p>
        </div>

        <div className="p-4 rounded-lg bg-canvas border border-line space-y-2">
          <div className="text-xs text-muted">Acoustic &amp; Stem Visualizers</div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded bg-surface border border-line">
            <button
              type="button"
              onClick={() => onChangeVisualizers(true)}
              className={`py-1 text-xs rounded transition-colors ${visualizers ? 'bg-panel text-cyan-accent font-medium border border-[#06B6D4]/40' : 'text-muted hover:text-ink'}`}
            >
              Show Visuals
            </button>
            <button
              type="button"
              onClick={() => onChangeVisualizers(false)}
              className={`py-1 text-xs rounded transition-colors ${!visualizers ? 'bg-panel text-ink font-medium border border-line-strong' : 'text-muted hover:text-ink'}`}
            >
              Audio Only
            </button>
          </div>
          <p className="text-[11px] text-subtle">Animated stem cross-section &amp; live click/bottom-out wave display.</p>
        </div>

        <div className="p-4 rounded-lg bg-canvas border border-line space-y-2">
          <div className="text-xs text-muted">Sound Modulator (PE Foam / Lube)</div>
          <div className="grid grid-cols-2 gap-1 p-1 rounded bg-surface border border-line">
            <button
              type="button"
              onClick={() => onChangeModRack(true)}
              className={`py-1 text-xs rounded transition-colors ${modRack ? 'bg-panel text-amber-accent font-medium border border-[#F59E0B]/40' : 'text-muted hover:text-ink'}`}
            >
              Show Controls
            </button>
            <button
              type="button"
              onClick={() => onChangeModRack(false)}
              className={`py-1 text-xs rounded transition-colors ${!modRack ? 'bg-panel text-ink font-medium border border-line-strong' : 'text-muted hover:text-ink'}`}
            >
              Hide for Now
            </button>
          </div>
          <p className="text-[11px] text-subtle">Simulate keyboard mods like PE foam, Krytox lube, and tape mod.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <button type="button" onClick={onBack} className="px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded border border-line-strong text-muted hover:text-ink self-start sm:self-auto">
          Back
        </button>
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <button
            type="button"
            onClick={() => onApplySetup({ complexity: selectedLevel, showVisualizers: visualizers, showModRack: modRack }, 'quiz')}
            className="px-4 py-2.5 sm:py-2 text-xs font-medium rounded-md border border-[#06B6D4]/50 bg-[#06B6D4]/12 text-cyan-tint hover:bg-[#06B6D4]/20 transition-colors text-center"
          >
            Apply &amp; Take Switch Quiz
          </button>
          <button
            type="button"
            onClick={() => onApplySetup({ complexity: selectedLevel, showVisualizers: visualizers, showModRack: modRack }, 'repository')}
            className="px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-md bg-[#F59E0B] text-[#0B0D10] hover:bg-[#FBBF24] transition-colors flex items-center justify-center gap-1.5"
          >
            Save &amp; Enter Studio
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
