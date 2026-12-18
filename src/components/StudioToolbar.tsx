import { BookOpen, Database, PlayCircle, Sliders, SlidersHorizontal, Tag } from 'lucide-react';
import type { ActiveTab } from './AppHeader';
import type { VisualDemoTopic } from './FeatureVisualDemos';

export function StudioToolbar({
  activeTab,
  showCostPredictor,
  onOpenPreferences,
  onOpenModulator,
  onToggleCostPredictor,
  onOpenVisualGuide,
  onOpenWiki,
  onOpenSources,
}: {
  activeTab: ActiveTab;
  showCostPredictor: boolean;
  onOpenPreferences: () => void;
  onOpenModulator: () => void;
  onToggleCostPredictor: () => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
  onOpenWiki: () => void;
  onOpenSources: () => void;
}) {
  const showModLauncher = activeTab === 'compare' || activeTab === 'playground';

  return (
    <div className="flex items-center justify-between gap-2 pb-2.5 sm:pb-3 border-b border-line overflow-x-auto no-scrollbar sm:overflow-visible sm:flex-wrap">
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenPreferences}
          className="px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:border-amber-mid hover:text-ink transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-muted shrink-0" />
          <span>Preferences</span>
        </button>

        {showModLauncher && (
          <button
            type="button"
            onClick={onOpenModulator}
            className="px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 transition-opacity flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span>Modulator</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {activeTab === 'repository' && (
          <button
            type="button"
            onClick={onOpenSources}
            title="Inspect & sync public switch data sources"
            className="px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-line-strong transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>Public Data Sources</span>
          </button>
        )}

        <button
          type="button"
          aria-pressed={showCostPredictor}
          title="Toggle 5-tier ($ to $$$$$) estimated cost predictor for switches & mods"
          onClick={onToggleCostPredictor}
          className={`px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
            showCostPredictor
              ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
              : 'border-line bg-surface text-muted hover:text-ink hover:border-line-strong'
          }`}
        >
          <Tag className="w-3.5 h-3.5 shrink-0" />
          <span>{showCostPredictor ? 'Cost: On' : 'Cost Tiers'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenVisualGuide('pe-foam')}
          className="px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-line-strong transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <PlayCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Demos</span>
        </button>

        <button
          type="button"
          onClick={onOpenWiki}
          className="px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-line-strong transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Wiki</span>
        </button>
      </div>
    </div>
  );
}
