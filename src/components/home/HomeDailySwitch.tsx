import { useMemo } from 'react';
import { ArrowRight, Dices, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import type { SurpriseModRecipe } from '../../data/surpriseModPool';
import type { SwitchProfile } from '../../types/switch';
import { getSwitchOfTheDay } from '../../utils/surpriseRecipes';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';

interface HomeDailySwitchProps {
  switches: SwitchProfile[];
  onOpenDailySurprise: (sw: SwitchProfile, recipe: SurpriseModRecipe) => void;
}

export function HomeDailySwitch({ switches, onOpenDailySurprise }: HomeDailySwitchProps) {
  const daily = useMemo(() => getSwitchOfTheDay(switches), [switches]);
  const summary = useMemo(() => getSwitchQuickSummary(daily.sw), [daily.sw]);

  return (
    <section className="bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 studio-card">
      <button
        type="button"
        onClick={() => onOpenDailySurprise(daily.sw, daily.recipe)}
        className="flex items-start sm:items-center gap-3.5 text-left min-w-0 flex-1 group"
      >
        <div className="p-2 rounded-lg bg-canvas border border-line group-hover:border-amber-accent transition-colors shrink-0">
          <SwitchGlyph sw={daily.sw} size={46} detailed />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
            <span className="font-medium text-amber-accent">Switch of the Day</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{daily.dateKey}</span>
            <span aria-hidden="true">·</span>
            <span>{daily.sw.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{daily.sw.type}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{daily.sw.bottomOutForce}gf</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-ink group-hover:text-amber-accent transition-colors leading-snug">
            {daily.sw.name}
          </h2>
          <p className="text-xs text-muted leading-relaxed line-clamp-2">{summary.shortDesc}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3 leading-snug">
            <span>
              Paired Mod: <span className="font-semibold text-ink">{daily.recipe.name}</span> — {daily.recipe.summary}
            </span>
            <ProvenanceBadge
              kind="modeled"
              label="Simulated · RBJ DSP"
              title="Daily paired mod playback is simulated in real time via RBJ biquad DSP — not a lab recording of modded hardware."
              showIcon={false}
            />
          </div>
        </div>
      </button>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => acousticEngine.playTypingBurst(daily.sw, daily.recipe.mods, daily.sw.providers[0])}
          className="px-3.5 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-canvas text-ink-2 hover:text-ink hover:border-line-strong flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          Hear Daily Build
        </button>
        <button
          type="button"
          onClick={() => onOpenDailySurprise(daily.sw, daily.recipe)}
          className="px-4 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg border border-line-strong bg-surface-active text-ink hover:border-amber-accent flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Dices className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          Inspect in Glide Drawer
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </section>
  );
}
