import { lazy, Suspense, useMemo, useState } from 'react';
import { acousticEngine } from './audio/acousticEngine';
import { AppHeader } from './components/AppHeader';
import { HomeOverview } from './components/HomeOverview';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileModSheet } from './components/MobileModSheet';
import { ModulatorRack } from './components/ModulatorRack';
import { StudioFooter } from './components/StudioFooter';
import { StudioToolbar } from './components/StudioToolbar';
import { StudioVisualStage } from './components/StudioVisualStage';
import { useCatalogSync } from './hooks/useCatalogSync';
import { useIsDesktop } from './hooks/useIsDesktop';
import { useStudioAudio } from './hooks/useStudioAudio';
import { useStudioState } from './hooks/useStudioState';
import { useThemeMode } from './hooks/useThemeMode';
import { saveShowModRack, saveShowVisualizers } from './utils/storage';
import { normalizeCompareSlots, syncCompareWithSlots } from './utils/compareSlots';
import { cullDuplicateSwitches } from './utils/switchDeduplicator';
import { generateSurpriseModRecipe, pickRandomSwitches } from './utils/surpriseRecipes';
import type { SurpriseModRecipe } from './data/surpriseModPool';
import type { SwitchProfile } from './types/switch';

const RepositorySection = lazy(() => import('./components/RepositorySection').then((m) => ({ default: m.RepositorySection })));
const CompareLabView = lazy(() => import('./components/CompareLabView').then((m) => ({ default: m.CompareLabView })));
const TypingPlaygroundView = lazy(() => import('./components/TypingPlaygroundView').then((m) => ({ default: m.TypingPlaygroundView })));
const FindYourSwitchQuiz = lazy(() => import('./components/FindYourSwitchQuiz').then((m) => ({ default: m.FindYourSwitchQuiz })));
const SourcesScraperView = lazy(() => import('./components/SourcesScraperView').then((m) => ({ default: m.SourcesScraperView })));
const VisualGuideDrawer = lazy(() => import('./components/VisualGuideDrawer').then((m) => ({ default: m.VisualGuideDrawer })));
const CreditsLegalModal = lazy(() => import('./components/CreditsLegalModal').then((m) => ({ default: m.CreditsLegalModal })));

const LazyPanelFallback = () => (
  <div className="bg-surface border border-line rounded-lg p-6 text-xs font-mono text-muted animate-pulse">
    Loading studio workspace...
  </div>
);

export default function App() {
  const s = useStudioState();
  const { theme, toggleTheme } = useThemeMode();
  const isDesktop = useIsDesktop(1024);
  const [mobileModOpen, setMobileModOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const { switches: rawSwitches, sources, snapshotBuiltAt, syncNotice, handleScrapeSource, handleImportPack } = useCatalogSync(s.setActiveSwitchId);
  const dedupe = useMemo(() => cullDuplicateSwitches(rawSwitches), [rawSwitches]);
  const switches = dedupe.switches;
  const activeSwitch = useMemo(() => {
    const direct = switches.find((sw) => sw.id === s.activeSwitchId);
    if (direct) return direct;
    if (s.complexity === 'advanced') {
      const rawMatch = rawSwitches.find((sw) => sw.id === s.activeSwitchId);
      if (rawMatch) return rawMatch;
    }
    const redirectedId = dedupe.idRedirectMap.get(s.activeSwitchId);
    return (redirectedId ? switches.find((sw) => sw.id === redirectedId) : undefined) || switches[0];
  }, [switches, rawSwitches, dedupe.idRedirectMap, s.activeSwitchId, s.complexity]);
  const audio = useStudioAudio(activeSwitch, s.activeProviderId, s.mods, s.activeTab, s.setActiveSwitchId, s.setActiveProviderId);

  const isStudioWorkspace = s.activeTab === 'repository' || s.activeTab === 'compare' || s.activeTab === 'playground';
  const renderDesktopModSidebar = isStudioWorkspace && isDesktop && s.showModRackDrawer;
  const renderVisualStage = isStudioWorkspace && s.showVisualizers;

  const handleToggleModRack = () => {
    if (isDesktop) s.setShowModRackDrawer((p) => { saveShowModRack(!p); return !p; });
    else setMobileModOpen((p) => !p);
  };

  const applySurpriseRecipe = (sw: SwitchProfile, recipe: SurpriseModRecipe, jumpToRepo = false) => {
    const nextMods = { ...recipe.mods, bypassed: false };
    s.setActiveSwitchId(sw.id);
    s.setMods(nextMods);
    s.setActiveSurprise(recipe);
    if (jumpToRepo) s.setActiveTab('repository');
    acousticEngine.playAuditionCycle(sw, nextMods, audio.getProviderFor(sw));
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <AppHeader
        activeTab={s.activeTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectTab={s.setActiveTab}
        onAuditionActive={() => audio.handleAudition(activeSwitch)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-2.5 min-[400px]:px-4 sm:px-6 py-3.5 sm:py-6 space-y-4 sm:space-y-6">
        {isStudioWorkspace && (
          <StudioToolbar
            complexity={s.complexity} showVisualizers={s.showVisualizers} showModRackDrawer={isDesktop ? s.showModRackDrawer : mobileModOpen}
            showCostPredictor={s.showCostPredictor}
            onSetComplexity={s.handleSetComplexity}
            onToggleVisualizers={() => s.setShowVisualizers((p) => { saveShowVisualizers(!p); return !p; })}
            onToggleModRack={handleToggleModRack}
            onToggleCostPredictor={s.handleToggleCostPredictor}
            onOpenVisualGuide={s.openVisualGuide} onOpenSources={() => s.setActiveTab('sources')}
          />
        )}

        {s.activeTab === 'home' && (
          <HomeOverview
            switches={switches} currentPhase={audio.currentPhase} isCalibrated={s.isCalibrated} complexity={s.complexity}
            showVisualizers={s.showVisualizers} showModRack={s.showModRackDrawer}
            baselineId={s.baselineId} onChangeBaseline={s.handleSetBaseline}
            onApplySetup={s.handleApplyComfortSetup} onReopenSetup={() => s.setIsCalibrated(false)}
            onAudition={(sw) => audio.handleAudition(sw)} onStemDown={(sw) => audio.handleStemDown(sw, 'alpha')}
            onStemUp={(sw) => audio.handleStemUp(sw, 'alpha')}
            onOpenDailySurprise={(sw, recipe) => applySurpriseRecipe(sw, recipe, true)}
            onNavigate={s.setActiveTab} onOpenVisualGuide={s.openVisualGuide}
          />
        )}

        {s.activeTab !== 'home' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start">
            <div className={`@container/workspace min-w-0 ${renderDesktopModSidebar ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12'} space-y-5 sm:space-y-6`}>
              {renderVisualStage && (
                <StudioVisualStage
                  activeSwitch={activeSwitch} currentPhase={audio.currentPhase} recentEvents={audio.recentEvents}
                  complexity={s.complexity} mods={s.mods} baselineId={s.baselineId}
                  onStemDown={() => audio.handleStemDown(activeSwitch, 'alpha')} onStemUp={() => audio.handleStemUp(activeSwitch, 'alpha')}
                  onChangeBaseline={s.handleSetBaseline} onToggleBypass={s.handleToggleBypass}
                  onAudition={() => audio.handleAudition(activeSwitch)} onOpenVisualGuide={s.openVisualGuide}
                />
              )}

              <Suspense fallback={<LazyPanelFallback />}>
                {s.activeTab === 'repository' && (
                  <RepositorySection
                    switches={switches} rawSwitches={rawSwitches} dedupe={dedupe} activeSwitch={activeSwitch} activeProviderId={s.activeProviderId} favorites={s.favorites}
                    compareSlotAId={s.compare.slotAId} compareSlotBId={s.compare.slotBId} complexity={s.complexity}
                    mods={s.mods} baselineId={s.baselineId} activeSurprise={s.activeSurprise} showCostPredictor={s.showCostPredictor}
                    onChangeBaseline={s.handleSetBaseline} onToggleBypass={s.handleToggleBypass}
                    onApplyMods={(nextMods, sw) => {
                      s.setMods(nextMods);
                      acousticEngine.playTypingBurst(sw, nextMods, audio.getProviderFor(sw));
                    }}
                    onSelectSwitch={(id) => { s.setActiveSurprise(null); s.setActiveSwitchId(id); }}
                    onSelectProvider={s.setActiveProviderId}
                    onAudition={audio.handleAudition} onTypingBurst={audio.handleTypingBurst} onToggleFavorite={s.handleToggleFavorite}
                    onAssignCompareA={(id) => s.setCompare((p) => {
                      const slots = normalizeCompareSlots(p, switches);
                      slots[0] = { ...slots[0], switchId: id };
                      return syncCompareWithSlots(p, slots);
                    })}
                    onAssignCompareB={(id) => s.setCompare((p) => {
                      const slots = normalizeCompareSlots(p, switches);
                      slots[1] = { ...slots[1], switchId: id };
                      return syncCompareWithSlots(p, slots);
                    })}
                    onComparePair={(aId, bId) => {
                      s.setCompare((p) => {
                        const slots = normalizeCompareSlots(p, switches);
                        slots[0] = { ...slots[0], switchId: aId };
                        slots[1] = { ...slots[1], switchId: bId };
                        return syncCompareWithSlots(p, slots);
                      });
                      s.setActiveTab('compare');
                    }}
                    onSurpriseMe={() => {
                      const randomSw = pickRandomSwitches(switches, 1, [activeSwitch.id])[0] || activeSwitch;
                      applySurpriseRecipe(randomSw, generateSurpriseModRecipe(), false);
                    }}
                    onSaveSurprisePreset={(recipe) => s.handleSavePreset(`${activeSwitch.name.split(' ')[0]} · ${recipe.name}`, recipe.mods)}
                    onDismissSurprise={() => s.setActiveSurprise(null)}
                    lockedExtendedCount={sources.filter((src) => src.tier === 'extended' && !src.unlocked).length}
                    onUnlockExtended={() => handleScrapeSource('tier-extended', 'extended')}
                    onOpenSources={() => s.setActiveTab('sources')}
                    onOpenVisualGuide={s.openVisualGuide}
                  />
                )}

                {s.activeTab === 'compare' && (
                  <CompareLabView switches={switches} compare={s.compare} mods={s.mods} savedPresets={s.savedPresets} complexity={s.complexity} showCostPredictor={s.showCostPredictor} onUpdateCompare={s.setCompare} onAudition={audio.handleAudition} onTypingBurst={audio.handleTypingBurst} onOpenVisualGuide={s.openVisualGuide} />
                )}

                {s.activeTab === 'playground' && (
                  <TypingPlaygroundView
                    switches={switches} playgroundIds={s.playgroundIds} activeSwitch={activeSwitch} mods={s.mods} baselineId={s.baselineId}
                    complexity={s.complexity} showCostPredictor={s.showCostPredictor} onChangeBaseline={s.handleSetBaseline} onToggleBypass={s.handleToggleBypass}
                    onSelectSwitch={(id, silent) => {
                      const nextSw = switches.find((sw) => sw.id === id);
                      if (nextSw && !silent) audio.handleAudition(nextSw);
                      else s.setActiveSwitchId(id);
                    }}
                    onUpdatePlaygroundIds={s.setPlaygroundIds} onChangeMods={s.setMods}
                    onAudition={(sw, modsOverride) => audio.handleAudition(sw, undefined, modsOverride)}
                    onTypingBurst={(sw, modsOverride) => audio.handleTypingBurst(sw, undefined, modsOverride)}
                    onKeyDownSound={(role, modsOverride) => audio.handleStemDown(activeSwitch, role, modsOverride)}
                    onKeyUpSound={(role, modsOverride) => audio.handleStemUp(activeSwitch, role, modsOverride)}
                  />
                )}

                {s.activeTab === 'quiz' && (
                  <FindYourSwitchQuiz
                    switches={switches} onAudition={(sw) => audio.handleAudition(sw)} onTypingBurst={(sw) => audio.handleTypingBurst(sw)}
                    onApplySwitchAndMods={(sw, suggestedMods, options) => {
                      s.setActiveSwitchId(sw.id);
                      s.ensureInPlayground(sw.id);
                      const nextMods = s.applyModsOrDefault(suggestedMods);
                      if (options?.savePresetName) s.handleSavePreset(options.savePresetName, nextMods);
                      s.setActiveTab(options?.targetTab || 'repository');
                      acousticEngine.playTypingBurst(sw, nextMods, audio.getProviderFor(sw));
                    }}
                    onCompareTopTwo={(swA, swB) => {
                      s.setCompare((p) => {
                        const slots = normalizeCompareSlots(p, switches);
                        slots[0] = { ...slots[0], switchId: swA.id };
                        slots[1] = { ...slots[1], switchId: swB.id };
                        return syncCompareWithSlots(p, slots);
                      });
                      s.setActiveTab('compare');
                    }}
                  />
                )}

                {s.activeTab === 'sources' && (
                  <SourcesScraperView
                    sources={sources}
                    switches={switches}
                    snapshotBuiltAt={snapshotBuiltAt}
                    syncNotice={syncNotice}
                    onScrapeSource={handleScrapeSource}
                    onImportPack={handleImportPack}
                    onOpenCredits={() => setCreditsOpen(true)}
                  />
                )}
              </Suspense>
            </div>

            {renderDesktopModSidebar && (
              <div className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-[4.25rem] lg:h-[calc(100dvh-5rem)] lg:flex lg:flex-col">
                <ModulatorRack
                  variant="sidebar"
                  activeSwitch={activeSwitch}
                  mods={s.mods} complexity={s.complexity} showCostPredictor={s.showCostPredictor} onChange={s.setMods} savedPresets={s.savedPresets}
                  onSavePreset={(name) => s.handleSavePreset(name)} onDeletePreset={s.handleDeletePreset}
                  onTestSound={() => audio.handleAudition(activeSwitch)}
                  onTestSpacebar={() => acousticEngine.playAuditionCycle(activeSwitch, s.mods, audio.getProviderFor(activeSwitch), 'space')}
                  onOpenVisualGuide={s.openVisualGuide}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <MobileModSheet
        open={isStudioWorkspace && !isDesktop && mobileModOpen} activeSwitchName={activeSwitch.name} activeSwitch={activeSwitch}
        mods={s.mods} complexity={s.complexity} showCostPredictor={s.showCostPredictor} savedPresets={s.savedPresets}
        onClose={() => setMobileModOpen(false)} onChange={s.setMods}
        onSavePreset={(name) => s.handleSavePreset(name)} onDeletePreset={s.handleDeletePreset}
        onTestSound={() => audio.handleAudition(activeSwitch)}
        onTestSpacebar={() => acousticEngine.playAuditionCycle(activeSwitch, s.mods, audio.getProviderFor(activeSwitch), 'space')}
        onOpenVisualGuide={s.openVisualGuide}
      />

      <Suspense fallback={null}>
        {s.visualGuide.open && (
          <VisualGuideDrawer open={s.visualGuide.open} initialTopic={s.visualGuide.topic} onClose={() => s.setVisualGuide((p) => ({ ...p, open: false }))} />
        )}
        {creditsOpen && <CreditsLegalModal open={creditsOpen} onClose={() => setCreditsOpen(false)} />}
      </Suspense>
      <StudioFooter onOpenGuide={s.openVisualGuide} onOpenSources={() => s.setActiveTab('sources')} onOpenCredits={() => setCreditsOpen(true)} />
      <MobileBottomNav activeTab={s.activeTab} onSelectTab={s.setActiveTab} />
    </div>
  );
}
