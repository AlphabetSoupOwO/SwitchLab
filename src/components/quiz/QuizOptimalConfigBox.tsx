import { CheckCircle2, Keyboard, Sliders } from 'lucide-react';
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
    <div className="p-5 rounded-lg bg-canvas border border-[#06B6D4]/40 space-y-4">
      <div className="flex flex-col @2xl/workspace:flex-row @2xl/workspace:items-center justify-between gap-4 pb-3 border-b border-line">
        <div>
          <div className="text-xs font-mono text-cyan-accent">YOUR OPTIMAL BUILD CONFIG</div>
          <h4 className="text-base font-bold text-ink">
            {chosenSwitch.name} + {activeModShowcase.name}
          </h4>
          <p className="text-xs text-muted">
            Acoustic outcome: <span className="text-ink">{activeModShowcase.soundCharacter}</span>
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
            className="px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-md bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#155E75] dark:hover:bg-[#22D3EE] flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Keyboard className="w-3.5 h-3.5" /> Save &amp; Test in Playground
          </button>
          <button
            type="button"
            onClick={() =>
              onApplySwitchAndMods(chosenSwitch, activeModShowcase.mods, {
                targetTab: 'repository',
                savePresetName: presetTitle,
              })
            }
            className="px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#9A4108] dark:hover:bg-[#FBBF24] flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5" /> Save &amp; Load in Studio
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 @2xl/workspace:grid-cols-12 gap-5">
        <div className="@2xl/workspace:col-span-5 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
          <div className="p-2.5 rounded bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px]">PE FOAM</span>
            <span className="text-ink font-semibold">{activeModShowcase.mods.peFoam}%</span>
          </div>
          <div className="p-2.5 rounded bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px]">KRYTOX 205G0</span>
            <span className="text-ink font-semibold">{activeModShowcase.mods.lube205g0}%</span>
          </div>
          <div className="p-2.5 rounded bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px]">TEMPEST TAPE</span>
            <span className="text-ink font-semibold">{activeModShowcase.mods.tapeMod} Layers</span>
          </div>
          <div className="p-2.5 rounded bg-surface border border-line-soft">
            <span className="text-subtle block text-[11px]">CASE FOAM / FILM</span>
            <span className="text-ink font-semibold">
              {activeModShowcase.mods.caseFoam}% · {activeModShowcase.mods.switchFilm ? 'Filmed' : 'No Film'}
            </span>
          </div>
          <div className="p-2.5 rounded bg-surface border border-line-soft col-span-2">
            <span className="text-subtle block text-[11px]">PLATE &amp; KEYCAP PAIRING</span>
            <span className="text-amber-accent font-semibold uppercase">
              {activeModShowcase.mods.plateMaterial} Plate · {activeModShowcase.mods.keycapProfile}
            </span>
          </div>
        </div>

        <div className="@2xl/workspace:col-span-7 space-y-2">
          <div className="text-xs font-semibold text-ink-3">Recommended Assembly Steps</div>
          <ul className="space-y-2 text-xs text-muted">
            {activeModShowcase.buildTips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 leading-relaxed">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-accent shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
