import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Dices, Sliders } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import { PLAYGROUND_MOD_TASTERS, type SurpriseModRecipe } from '../data/surpriseModPool';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { generateSurpriseModRecipe } from '../utils/surpriseRecipes';

interface WildModButtonProps {
  activeSwitch: SwitchProfile;
  onApplyMods: (next: ModRackState) => void;
  onRolled?: (recipe: SurpriseModRecipe) => void;
  skipAudio?: boolean;
  className?: string;
}

export function WildModFlavorButton({ activeSwitch, onApplyMods, onRolled, skipAudio = false, className }: WildModButtonProps) {
  const [lastRollName, setLastRollName] = useState<string | null>(null);

  const handleWildRoll = () => {
    const recipe = generateSurpriseModRecipe();
    const nextMods: ModRackState = { ...recipe.mods, bypassed: false };
    onApplyMods(nextMods);
    setLastRollName(`${recipe.name}: ${recipe.summary}`);
    onRolled?.(recipe);
    if (!skipAudio) {
      acousticEngine.playTypingBurst(activeSwitch, nextMods, activeSwitch.providers[0]);
    }
  };

  return (
    <button
      type="button"
      onClick={handleWildRoll}
      title={lastRollName ? `Last wild roll — ${lastRollName}` : 'Roll a random wild mod flavor for this switch'}
      className={className ?? 'px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0'}
    >
      <Dices className="w-3.5 h-3.5 shrink-0" />
      <span>Wild Mod Flavor</span>
    </button>
  );
}

interface PlaygroundModTasterProps {
  activeSwitch: SwitchProfile;
  mods: ModRackState;
  onApplyMods: (next: ModRackState) => void;
}

export function PlaygroundModTaster({ activeSwitch, mods, onApplyMods }: PlaygroundModTasterProps) {
  const [expanded, setExpanded] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wildRecipe, setWildRecipe] = useState<SurpriseModRecipe | null>(null);

  const activePreset = !mods.bypassed ? PLAYGROUND_MOD_TASTERS.find((f) => f.id === selectedId) : undefined;
  const activeWild = !mods.bypassed && wildRecipe && selectedId === wildRecipe.id ? wildRecipe : null;
  const activeLabel = activeWild?.name ?? activePreset?.name;

  const applyPreset = (recipe: SurpriseModRecipe) => {
    const nextMods: ModRackState = { ...recipe.mods, bypassed: false };
    onApplyMods(nextMods);
    setSelectedId(recipe.id);
    setWildRecipe(null);
    acousticEngine.playTypingBurst(activeSwitch, nextMods, activeSwitch.providers[0]);
  };

  return (
    <div className="pt-3 border-t border-line space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex items-center gap-2 text-left py-1 pr-2 rounded hover:text-amber-accent transition-colors min-w-0"
        >
          {expanded ? <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />}
          <Sliders className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          <span className="text-xs font-semibold text-ink">Mod Flavor Taster</span>
          <span className="font-mono text-[11px] text-muted truncate">
            {activeLabel ? `· ${activeLabel}` : '· 6 contrasting builds'}
          </span>
        </button>

        <WildModFlavorButton
          activeSwitch={activeSwitch}
          onApplyMods={onApplyMods}
          onRolled={(recipe) => {
            setSelectedId(recipe.id);
            setWildRecipe(recipe);
          }}
        />
      </div>

      {activeWild && (
        <div className="px-3 py-2 rounded-lg border border-amber-mid bg-amber-soft/50 text-xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-amber-tint">{activeWild.name}:</span>{' '}
            <span className="text-ink-2">{activeWild.summary}</span>
          </div>
          <span className="font-mono text-[10px] uppercase text-amber-accent">{activeWild.tier}</span>
        </div>
      )}

      {expanded && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-muted leading-snug">
            Testing <span className="text-ink font-medium">{activeSwitch.name}</span> solo — click any build below to audition how distinctive mods transform this exact switch.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {PLAYGROUND_MOD_TASTERS.map((flavor) => {
              const isSelected = !mods.bypassed && selectedId === flavor.id;
              return (
                <button
                  key={flavor.id}
                  type="button"
                  onClick={() => applyPreset(flavor)}
                  className={`p-2.5 rounded-xl border text-left transition-colors space-y-1 ${
                    isSelected
                      ? 'border-amber-accent bg-amber-soft/75'
                      : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold flex items-center gap-1.5 ${isSelected ? 'text-amber-tint' : 'text-ink'}`}>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-accent shrink-0" />}
                      {flavor.name}
                    </span>
                    <span className={`font-mono text-[10px] capitalize shrink-0 ${flavor.tier === 'wacky' ? 'text-amber-accent' : 'text-muted'}`}>
                      {flavor.tier}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted leading-snug">{flavor.summary}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
