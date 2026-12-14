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
    <div className="pt-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-canvas border border-[#F59E0B]/45">
        <div className="flex items-center gap-3.5 min-w-0">
          <SwitchGlyph sw={chosenSwitch} size={44} />
          <div className="min-w-0">
            <div className="text-xs font-mono text-amber-accent">PART 2 OF 2 · MOD SHOWCASE FOR SELECTED SWITCH</div>
            <h3 className="text-base font-bold text-ink leading-snug">{chosenSwitch.name}</h3>
            <p className="text-xs text-muted leading-relaxed">
              {chosenSwitch.brand} · <span className="capitalize">{chosenSwitch.type}</span> · {chosenSwitch.actuationForce}g / {chosenSwitch.bottomOutForce}g · {chosenSwitch.stemMaterial}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onChangeSwitch}
          className="px-3.5 py-2 text-xs font-medium rounded border border-line-strong bg-surface text-ink-3 hover:text-ink flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Change Switch
        </button>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-ink">
          Audition Typical Mods Applicable to {chosenSwitch.name} — Pick the Sound You Like Best
        </h4>
        <p className="text-xs text-muted">
          Every button below plays <strong className="text-ink">{chosenSwitch.name}</strong> through that exact mod stack so you can choose your optimal setup.
        </p>
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-2 @3xl/workspace:grid-cols-3 gap-4">
        {modShowcases.map((sc) => {
          const isSelected = activeModShowcase.id === sc.id;
          return (
            <article
              key={sc.id}
              className={`p-4 rounded-lg border flex flex-col justify-between gap-4 transition-colors ${
                isSelected ? 'bg-surface-active border-[#06B6D4]' : 'bg-canvas border-line hover:border-line-strong'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className={sc.recommendedForGoal ? 'text-amber-accent font-semibold' : 'text-subtle'}>
                    {sc.recommendedForGoal ? 'Top Match for Goal' : sc.difficulty}
                  </span>
                  <span className="text-muted">{sc.difficulty}</span>
                </div>
                <div>
                  <h5 className="text-sm font-bold text-ink">{sc.name}</h5>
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

              <div className="space-y-2 pt-2 border-t border-line">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAuditionShowcase(sc, 'key')}
                    className="flex-1 py-2 sm:py-1.5 px-2.5 text-xs font-medium rounded border border-line-strong bg-surface text-ink hover:border-[#F59E0B] flex items-center justify-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-amber-accent" /> Key
                  </button>
                  <button
                    type="button"
                    onClick={() => onAuditionShowcase(sc, 'burst')}
                    className="flex-1 py-2 sm:py-1.5 px-2.5 text-xs font-medium rounded border border-line-strong bg-surface text-ink hover:border-[#06B6D4] flex items-center justify-center gap-1"
                  >
                    <AudioLines className="w-3.5 h-3.5 text-cyan-accent" /> Typing Burst
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onAuditionShowcase(sc, 'burst')}
                  className={`w-full py-2 px-3 text-xs font-semibold rounded transition-colors ${
                    isSelected ? 'bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10]' : 'bg-panel border border-line-strong text-ink-2 hover:border-[#0E7490] dark:hover:border-[#06B6D4]'
                  }`}
                >
                  {isSelected ? 'Selected Preferred Sound' : 'I Like This Sound'}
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
