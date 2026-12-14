import type { SurpriseModRecipe } from '../data/surpriseModPool';
import type { AcousticPhase, BaselineId, ComplexityLevel, SwitchProfile } from '../types/switch';
import { ComfortSetupCard, type ComfortSetupResult } from './ComfortSetupCard';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { HomeCraftGallery } from './home/HomeCraftGallery';
import { HomeDailySwitch } from './home/HomeDailySwitch';
import { HomeHeroSection } from './home/HomeHeroSection';
import { HomeModShowcase } from './home/HomeModShowcase';
import { HomeNavigationIndex } from './home/HomeNavigationIndex';
import { HomeSwitchTypesGrid } from './home/HomeSwitchTypesGrid';

export type { ComplexityLevel };

interface HomeOverviewProps {
  switches: SwitchProfile[];
  currentPhase: AcousticPhase;
  isCalibrated: boolean;
  complexity: ComplexityLevel;
  showVisualizers: boolean;
  showModRack: boolean;
  baselineId: BaselineId;
  onChangeBaseline: (id: BaselineId) => void;
  onApplySetup: (setup: ComfortSetupResult, navigateTo?: 'repository' | 'quiz') => void;
  onReopenSetup: () => void;
  onAudition: (sw: SwitchProfile) => void;
  onStemDown: (sw: SwitchProfile) => void;
  onStemUp: (sw: SwitchProfile) => void;
  onOpenDailySurprise: (sw: SwitchProfile, recipe: SurpriseModRecipe) => void;
  onNavigate: (tab: 'repository' | 'compare' | 'playground' | 'quiz' | 'sources') => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}

export function HomeOverview({
  switches, currentPhase, isCalibrated, complexity, showVisualizers, showModRack,
  baselineId, onChangeBaseline, onApplySetup, onReopenSetup, onAudition, onStemDown, onStemUp,
  onOpenDailySurprise, onNavigate, onOpenVisualGuide,
}: HomeOverviewProps) {
  return (
    <div className="space-y-8 sm:space-y-11 py-1 sm:py-3">
      <HomeHeroSection
        switches={switches}
        currentPhase={currentPhase}
        onAudition={onAudition}
        onStemDown={onStemDown}
        onStemUp={onStemUp}
        onNavigate={onNavigate}
      />
      <div className="space-y-4">
        <HomeDailySwitch switches={switches} onOpenDailySurprise={onOpenDailySurprise} />
        <ComfortSetupCard
          isCalibrated={isCalibrated}
          currentComplexity={complexity}
          currentShowVisualizers={showVisualizers}
          currentShowModRack={showModRack}
          baselineId={baselineId}
          onChangeBaseline={onChangeBaseline}
          onApplySetup={onApplySetup}
          onReopenSetup={onReopenSetup}
        />
      </div>
      <HomeCraftGallery onOpenVisualGuide={onOpenVisualGuide} />
      <HomeSwitchTypesGrid switches={switches} onAudition={onAudition} onOpenVisualGuide={onOpenVisualGuide} />
      <HomeModShowcase switches={switches} onOpenVisualGuide={onOpenVisualGuide} />
      <HomeNavigationIndex onNavigate={onNavigate} onOpenVisualGuide={onOpenVisualGuide} />
    </div>
  );
}
