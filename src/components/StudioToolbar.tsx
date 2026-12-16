import { BookOpen, Database, Sliders, Tag, Waves } from 'lucide-react';
import type { ComplexityLevel } from '../types/switch';
import type { VisualDemoTopic } from './FeatureVisualDemos';

const COMPLEXITY_LEVELS: Array<{ id: ComplexityLevel; label: string }> = [
  { id: 'simple', label: 'Simple' },
  { id: 'standard', label: 'Normal' },
  { id: 'pro', label: 'Studio' },
  { id: 'advanced', label: 'Advanced' },
];

export function StudioToolbar({
  complexity,
  showVisualizers,
  showModRackDrawer,
  showCostPredictor,
  onSetComplexity,
  onToggleVisualizers,
  onToggleModRack,
  onToggleCostPredictor,
  onOpenVisualGuide,
  onOpenSources,
}: {
  complexity: ComplexityLevel;
  showVisualizers: boolean;
  showModRackDrawer: boolean;
  showCostPredictor: boolean;
  onSetComplexity: (level: ComplexityLevel) => void;
  onToggleVisualizers: () => void;
  onToggleModRack: () => void;
  onToggleCostPredictor: () => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
  onOpenSources: () => void;
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 pb-3.5 sm:pb-4 border-b border-line">
      <div className="flex items-center gap-2 min-w-0">
        <span className="hidden sm:inline text-xs text-muted shrink-0">Detail Level:</span>
        <div className="grid grid-cols-2 min-[380px]:grid-cols-4 sm:inline-flex flex-1 sm:flex-initial items-center gap-1 p-1 rounded-md bg-surface border border-line">
          {COMPLEXITY_LEVELS.map((lvl) => {
            const active = complexity === lvl.id;
            const activeColors = lvl.id === 'advanced'
              ? 'bg-cyan-soft text-cyan-accent border border-[#0E7490]/45 font-semibold'
              : lvl.id === 'pro'
                ? 'bg-indigo-soft text-indigo-accent border border-[#4338CA]/40 font-semibold'
                : 'bg-amber-soft text-amber-accent border border-[#B45309]/45 font-semibold';
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onSetComplexity(lvl.id)}
                className={`px-2 sm:px-3 py-1.5 sm:py-1 text-[11px] sm:text-xs font-medium rounded transition-colors whitespace-nowrap text-center ${
                  active ? activeColors : 'text-muted hover:text-ink'
                }`}
              >
                {lvl.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 min-[480px]:grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onToggleVisualizers}
          className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap min-w-0 ${
            showVisualizers ? 'border-[#0E7490]/50 bg-cyan-soft text-cyan-tint font-semibold' : 'border-line-strong bg-surface text-ink-3 hover:border-muted'
          }`}
        >
          <Waves className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{showVisualizers ? 'Hide Visuals' : 'Visualizers'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleModRack}
          className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap min-w-0 ${
            showModRackDrawer ? 'border-[#B45309]/50 bg-amber-soft text-amber-tint font-semibold' : 'border-line-strong bg-surface text-ink-3 hover:border-amber-accent'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{showModRackDrawer ? 'Hide Modulator' : 'Sound Modulator'}</span>
        </button>

        <button
          type="button"
          aria-pressed={showCostPredictor}
          title="Toggle 5-tier ($ to $$$$$) estimated cost predictor for switches & mods"
          onClick={onToggleCostPredictor}
          className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap min-w-0 ${
            showCostPredictor ? 'border-[#047857]/50 bg-emerald-soft text-emerald-accent font-semibold' : 'border-line-strong bg-surface text-ink-3 hover:border-[#047857]'
          }`}
        >
          <Tag className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{showCostPredictor ? 'Cost Tiers: On' : 'Cost Tiers'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenVisualGuide('pe-foam')}
          className="px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-line-strong bg-surface text-ink-3 hover:border-[#4338CA] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap min-w-0"
        >
          <BookOpen className="w-3.5 h-3.5 text-indigo-accent shrink-0" />
          <span className="truncate">Visual Guides</span>
        </button>

        <button
          type="button"
          onClick={onOpenSources}
          className="col-span-2 sm:col-span-1 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border border-line-strong bg-surface text-ink-3 hover:border-[#047857] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap min-w-0"
        >
          <Database className="w-3.5 h-3.5 text-emerald-accent shrink-0" />
          <span className="truncate">Public Sources</span>
        </button>
      </div>
    </div>
  );
}
