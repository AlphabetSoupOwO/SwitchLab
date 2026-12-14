import { useState } from 'react';
import { Bookmark, Check, Dices, X } from 'lucide-react';
import type { SurpriseModRecipe } from '../../data/surpriseModPool';

interface RepositorySurpriseBannerProps {
  recipe: SurpriseModRecipe;
  onRollAgain: () => void;
  onSaveRecipe?: (recipe: SurpriseModRecipe) => void;
  onDismiss?: () => void;
}

const TIER_LABEL: Record<SurpriseModRecipe['tier'], string> = {
  cool: 'Cool Oddity',
  unusual: 'Unusual Pairing',
  wacky: 'Wacky Lab Build',
};

export function RepositorySurpriseBanner({
  recipe,
  onRollAgain,
  onSaveRecipe,
  onDismiss,
}: RepositorySurpriseBannerProps) {
  const [savedId, setSavedId] = useState<string | null>(null);
  const isSaved = savedId === recipe.id;

  return (
    <div className="px-3.5 py-2.5 rounded-md border border-[#06B6D4]/40 bg-[#06B6D4]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
      <div className="min-w-0 space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-mono font-semibold text-cyan-accent">{TIER_LABEL[recipe.tier]}</span>
          <span aria-hidden="true" className="text-subtle">·</span>
          <span className="font-semibold text-ink">{recipe.name}</span>
        </div>
        <p className="text-muted leading-snug">{recipe.summary}</p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onSaveRecipe && (
          <button
            type="button"
            onClick={() => {
              onSaveRecipe(recipe);
              setSavedId(recipe.id);
            }}
            className="px-2.5 py-1.5 text-xs font-medium rounded border border-line-strong bg-canvas text-ink-2 hover:border-[#F59E0B] flex items-center gap-1 whitespace-nowrap"
          >
            {isSaved ? <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#10B981]" /> : <Bookmark className="w-3.5 h-3.5 text-amber-accent" />}
            {isSaved ? 'Saved Preset' : 'Save Recipe'}
          </button>
        )}
        <button
          type="button"
          onClick={onRollAgain}
          className="px-2.5 py-1.5 text-xs font-semibold rounded bg-[#0891B2] dark:bg-[#06B6D4] text-white dark:text-[#0B0D10] hover:bg-[#0E7490] dark:hover:bg-[#22D3EE] flex items-center gap-1 whitespace-nowrap"
        >
          <Dices className="w-3.5 h-3.5" />
          Roll Again
        </button>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss surprise notice"
            className="p-1.5 rounded text-muted hover:text-ink"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
