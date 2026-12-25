import { SlidersHorizontal } from 'lucide-react';
import { FAMILIAR_BASELINES } from '../data/baselineProfiles';
import type { SurpriseModRecipe } from '../data/surpriseModPool';
import type { BaselineId, SwitchProfile } from '../types/switch';
import type { ActiveTab } from './AppHeader';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { HomeCapabilitiesGrid } from './home/HomeCapabilitiesGrid';
import { HomeCraftGallery } from './home/HomeCraftGallery';
import { HomeDailySwitch } from './home/HomeDailySwitch';
import { HomeHeroSection } from './home/HomeHeroSection';
import { HomeNavigationIndex } from './home/HomeNavigationIndex';

interface HomeOverviewProps {
  switches: SwitchProfile[];
  rawCount?: number;
  quarantinedCount?: number;
  baselineId: BaselineId;
  onOpenPreferences: () => void;
  onAudition: (sw: SwitchProfile) => void;
  onStemDown: (sw: SwitchProfile) => void;
  onStemUp: (sw: SwitchProfile) => void;
  onOpenDailySurprise: (sw: SwitchProfile, recipe: SurpriseModRecipe) => void;
  onNavigate: (tab: ActiveTab) => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}

export function HomeOverview({
  switches,
  rawCount,
  quarantinedCount = 0,
  baselineId,
  onOpenPreferences,
  onAudition,
  onStemDown,
  onStemUp,
  onOpenDailySurprise,
  onNavigate,
  onOpenVisualGuide,
}: HomeOverviewProps) {
  const baselineLabel = FAMILIAR_BASELINES.find((b) => b.id === baselineId)?.shortName || 'No baseline selected';

  return (
    <div className="space-y-8 sm:space-y-10 py-1 sm:py-3">
      <HomeHeroSection
        switches={switches}
        rawCount={rawCount}
        quarantinedCount={quarantinedCount}
        onAudition={onAudition}
        onStemDown={onStemDown}
        onStemUp={onStemUp}
        onNavigate={onNavigate}
      />

      <div className="bg-surface border border-line rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs studio-card">
        <div className="text-muted">
          Baseline Translator: <strong className="text-ink font-medium">{baselineLabel}</strong>
          <span aria-hidden="true"> · </span>
          <span>All specs &amp; sound tools unlocked with zero mode gates</span>
        </div>
        <button
          type="button"
          onClick={onOpenPreferences}
          className="self-start sm:self-auto px-3 py-1.5 rounded-md border border-line bg-canvas text-ink-2 hover:text-ink hover:border-amber-accent flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-accent" />
          Preferences &amp; Theme
        </button>
      </div>

      <HomeCapabilitiesGrid onNavigate={onNavigate} />
      <HomeDailySwitch switches={switches} onOpenDailySurprise={onOpenDailySurprise} />
      <HomeCraftGallery onOpenVisualGuide={onOpenVisualGuide} />
      <HomeNavigationIndex onNavigate={onNavigate} onOpenVisualGuide={onOpenVisualGuide} />
    </div>
  );
}
