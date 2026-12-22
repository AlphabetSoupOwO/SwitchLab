import { Check, Keyboard, Sliders } from 'lucide-react';
import type { ModRackState, ModShowcaseOption, SwitchProfile } from '../../types/switch';

interface QuizOptimalConfigBoxProps {
  chosenSwitch: SwitchProfile;
  activeModShowcase: ModShowcaseOption;
  onApplySwitchAndMods: (
    sw: SwitchProfile,
    suggestedMods?: Partial<ModRackState>,
    options?: { targetTab?: 'repository' | 'playground'; savePresetName?: string }
  ) => void;
}

export function QuizOptimalConfigBox({
  chosenSwitch,
  activeModShowcase,
  onApplySwitchAndMods,
}: QuizOptimalConfigBoxProps) {
  const presetTitle = `${chosenSwitch.name.split(' ')[0]} · ${activeModShowcase.name}`;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-canvas border border-line space-y-4">
      <div className="flex flex-col @2xl/workspace:flex-row @2xl/workspace:items-center justify-between gap-4 pb-3 border-b border-line-soft">
        <div className="space-y-0.5">
          <div className="text-[11px] font-mono text-subtle">Selected build configuration</div>
          <h4 className="text-base font-semibold text-ink">
            {chosenSwitch.name} + {activeModShowcase.name}
          </h4>
          <p className="text-xs text-muted">
            Acoustic outcome: <span className="text-ink-2">{activeModShowcase.soundCharacter}</span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onApplySwitchAndMods(chosenSwitch, activeModShowcase.mods, {
                targetTab: 'playground',
                savePresetName: presetTitle,
              })
            }
            className="h-9 px-3.5 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-mid flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Keyboard className="w-3.5 h-3.5 shrink-0" /> Test in Playground
          </button>
          <button
            type="button"
            onClick={() =>
              onApplySwitchAndMods(chosenSwitch, activeModShowcase.mods, {
                targetTab: 'repository',
                savePresetName: presetTitle,
              })
            }
            className="h-9 px-4 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" /> Load in Studio
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 @2xl/workspace:grid-cols-12 gap-5">
        <div className="@2xl/workspace:col-span-5 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
          <div className="p-2.5 rounded-lg bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px] font-sans">PE Foam</span>
            <span className="text-ink font-semibold">{activeModShowcase.mods.peFoam}%</span>
          </div>
          <div className="p-2.5 rounded-lg bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px] font-sans">Krytox 205g0</span>
            <span className="text-ink font-semibold">{activeModShowcase.mods.lube205g0}%</span>
          </div>
          <div className="p-2.5 rounded-lg bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px] font-sans">Tempest Tape</span>
            <span className="text-ink font-semibold">{activeModShowcase.mods.tapeMod} Layers</span>
          </div>
          <div className="p-2.5 rounded-lg bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px] font-sans">Case Foam / Film</span>
            <span className="text-ink font-semibold">
              {activeModShowcase.mods.caseFoam}% · {activeModShowcase.mods.switchFilm ? 'Filmed' : 'No Film'}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-surface border border-line-soft col-span-2">
            <span className="text-subtle block text-[11px] font-sans">Plate &amp; Keycap Pairing</span>
            <span className="text-ink font-semibold uppercase">
              {activeModShowcase.mods.plateMaterial} Plate · {activeModShowcase.mods.keycapProfile}
            </span>
          </div>
        </div>

        <div className="@2xl/workspace:col-span-7 space-y-2">
          <div className="text-xs font-semibold text-ink-2">Recommended Assembly Steps</div>
          <ul className="space-y-1.5 text-xs text-muted">
            {activeModShowcase.buildTips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 leading-relaxed">
                <Check className="w-3.5 h-3.5 text-subtle shrink-0 mt-0.5" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
