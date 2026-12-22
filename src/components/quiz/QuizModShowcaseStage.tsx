import { ArrowLeft, AudioLines, Volume2 } from 'lucide-react';
import type { ModRackState, ModShowcaseOption, SwitchProfile } from '../../types/switch';
import { SwitchGlyph } from '../SwitchGlyph';
import { QuizOptimalConfigBox } from './QuizOptimalConfigBox';

interface QuizModShowcaseStageProps {
  chosenSwitch: SwitchProfile;
  modShowcases: ModShowcaseOption[];
  activeModShowcase: ModShowcaseOption;
  onChangeSwitch: () => void;
  onAuditionShowcase: (showcase: ModShowcaseOption, mode: 'key' | 'burst') => void;
  onApplySwitchAndMods: (
    sw: SwitchProfile,
    suggestedMods?: Partial<ModRackState>,
    options?: { targetTab?: 'repository' | 'playground'; savePresetName?: string }
  ) => void;
}

export function QuizModShowcaseStage({
  chosenSwitch,
  modShowcases,
  activeModShowcase,
  onChangeSwitch,
  onAuditionShowcase,
  onApplySwitchAndMods,
}: QuizModShowcaseStageProps) {
  return (
    <div className="pt-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-canvas border border-line">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-surface border border-line shrink-0">
            <SwitchGlyph sw={chosenSwitch} size={40} detailed={false} />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="text-[11px] font-mono text-subtle">Part 2 of 2 · Mod showcase</div>
            <h3 className="text-base font-semibold text-ink leading-snug">{chosenSwitch.name}</h3>
            <p className="text-xs text-muted font-mono tabular-nums">
              {chosenSwitch.brand} · <span className="capitalize">{chosenSwitch.type}</span> · {chosenSwitch.actuationForce}g / {chosenSwitch.bottomOutForce}g · {chosenSwitch.stemMaterial}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onChangeSwitch}
          className="h-9 sm:h-8 px-3 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Change Switch
        </button>
      </div>

      <div className="space-y-0.5">
        <h4 className="text-sm font-semibold text-ink">
          Audition mod stacks on {chosenSwitch.name}
        </h4>
        <p className="text-xs text-muted">
          Every preview plays <strong className="font-medium text-ink-2">{chosenSwitch.name}</strong> through that exact DSP mod chain.
        </p>
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-2 @3xl/workspace:grid-cols-3 gap-3.5 items-stretch">
        {modShowcases.map((sc) => {
          const isSelected = activeModShowcase.id === sc.id;
          return (
            <article
              key={sc.id}
              className={`h-full p-4 rounded-xl border flex flex-col justify-between gap-3.5 transition-colors ${
                isSelected ? 'bg-surface-active border-amber-accent' : 'bg-canvas border-line hover:border-line-strong'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className={sc.recommendedForGoal ? 'text-amber-tint font-medium' : 'text-subtle'}>
                    {sc.recommendedForGoal ? 'Recommended for goal' : 'Alternative recipe'}
                  </span>
                  <span className="text-subtle">{sc.difficulty}</span>
                </div>
                <div>
                  <h5 className="text-sm font-semibold text-ink">{sc.name}</h5>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">{sc.tagline}</p>
                </div>
                <div className="pt-2 border-t border-line-soft grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-ink-3">
                  <span>PE Foam: {sc.mods.peFoam}%</span>
                  <span>205g0 Lube: {sc.mods.lube205g0}%</span>
                  <span>Tape: {sc.mods.tapeMod} Layers</span>
                  <span>Film: {sc.mods.switchFilm ? 'Yes' : 'No'}</span>
                  <span>Plate: {sc.mods.plateMaterial.toUpperCase()}</span>
                  <span>Caps: {sc.mods.keycapProfile.toUpperCase()}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2.5 border-t border-line-soft">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAuditionShowcase(sc, 'key')}
                    className="flex-1 h-8 px-2.5 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center justify-center gap-1 transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5 shrink-0" /> Key
                  </button>
                  <button
                    type="button"
                    onClick={() => onAuditionShowcase(sc, 'burst')}
                    className="flex-1 h-8 px-2.5 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center justify-center gap-1 transition-colors"
                  >
                    <AudioLines className="w-3.5 h-3.5 shrink-0" /> Burst
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onAuditionShowcase(sc, 'burst')}
                  className={`w-full h-9 px-3 text-xs font-semibold rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-cta text-cta-ink hover:bg-cta-hover'
                      : 'border border-line-strong bg-surface text-ink hover:border-amber-mid'
                  }`}
                >
                  {isSelected ? 'Selected Recipe' : 'Use This Recipe'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <QuizOptimalConfigBox
        chosenSwitch={chosenSwitch}
        activeModShowcase={activeModShowcase}
        onApplySwitchAndMods={onApplySwitchAndMods}
      />
    </div>
  );
}
