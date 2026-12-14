import { useMemo } from 'react';
import { ArrowRight, Dices, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import type { SurpriseModRecipe } from '../../data/surpriseModPool';
import type { SwitchProfile } from '../../types/switch';
import { getSwitchOfTheDay } from '../../utils/surpriseRecipes';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { SwitchGlyph } from '../SwitchGlyph';

interface HomeDailySwitchProps {
  switches: SwitchProfile[];
  onOpenDailySurprise: (sw: SwitchProfile, recipe: SurpriseModRecipe) => void;
}

export function HomeDailySwitch({ switches, onOpenDailySurprise }: HomeDailySwitchProps) {
  const daily = useMemo(() => getSwitchOfTheDay(switches), [switches]);
  const summary = useMemo(() => getSwitchQuickSummary(daily.sw), [daily.sw]);

  return (
    <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 studio-card">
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
            <span className="font-mono font-semibold text-amber-accent">Switch of the Day</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{daily.dateKey}</span>
            <span aria-hidden="true">·</span>
            <span>{daily.sw.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize text-indigo-accent font-medium">{daily.sw.type}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{daily.sw.bottomOutForce}gf</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-ink group-hover:text-amber-accent transition-colors leading-snug">
            {daily.sw.name}
          </h2>
          <p className="text-xs text-muted leading-relaxed line-clamp-2">{summary.shortDesc}</p>
          <p className="text-xs text-emerald-accent leading-snug">
            Today&apos;s Surprise Build: <span className="font-semibold">{daily.recipe.name}</span> — {daily.recipe.summary}
          </p>
        </div>
      </button>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => acousticEngine.playTypingBurst(daily.sw, daily.recipe.mods, daily.sw.providers[0])}
          className="px-3.5 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md border border-line-strong bg-canvas text-ink-2 hover:border-[#0E7490] dark:hover:border-[#06B6D4] flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5 text-cyan-accent shrink-0" />
          Hear Daily Build
        </button>
        <button
          type="button"
          onClick={() => onOpenDailySurprise(daily.sw, daily.recipe)}
          className="px-4 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#92400E] dark:hover:bg-[#FBBF24] flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Dices className="w-3.5 h-3.5 shrink-0" />
          Open Surprise in Repository
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </section>
  );
}
