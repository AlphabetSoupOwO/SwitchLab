import { useEffect, lazy, Suspense, useMemo, useState } from 'react';
import { acousticEngine } from './audio/acousticEngine';
import { AppHeader } from './components/AppHeader';
import { HomeOverview } from './components/HomeOverview';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileModSheet } from './components/MobileModSheet';
import { PreferencesModal } from './components/PreferencesModal';
import { StudioFooter } from './components/StudioFooter';
import { StudioToolbar } from './components/StudioToolbar';
import { useCatalogSync } from './hooks/useCatalogSync';
import { useStudioAudio } from './hooks/useStudioAudio';
import { useStudioState } from './hooks/useStudioState';
import { useThemeMode } from './hooks/useThemeMode';
import {
  buildBracketWinnerWinMap, loadBracketWinners, loadRepoWinnersFilter, recordBracketWinner,
  removeBracketWinner, saveBracketWinners, saveRepoWinnersFilter, syncRepoWinnersQueryParam,
  unrecordBracketWinner, type BracketWinnerInput,
} from './utils/bracketWinners';
import { getCompareSlotLabelMap, normalizeCompareSlots, syncCompareAligned, toggleCompareSwitch } from './utils/compareSlots';
import { cullDuplicateSwitches } from './utils/switchDeduplicator';
import { partitionQuarantinedSwitches } from './utils/switchQuarantine';
import { generateSurpriseModRecipe, pickRandomSwitches } from './utils/surpriseRecipes';
import type { SurpriseModRecipe } from './data/surpriseModPool';
import type { BracketWinnerRecord } from './types/bracket';
import type { SwitchProfile } from './types/switch';

const RepositorySection = lazy(() => import('./components/RepositorySection').then((m) => ({ default: m.RepositorySection })));
const CompareLabView = lazy(() => import('./components/CompareLabView').then((m) => ({ default: m.CompareLabView })));
const TypingPlaygroundView = lazy(() => import('./components/TypingPlaygroundView').then((m) => ({ default: m.TypingPlaygroundView })));
const FindYourSwitchQuiz = lazy(() => import('./components/FindYourSwitchQuiz').then((m) => ({ default: m.FindYourSwitchQuiz })));
const WikiView = lazy(() => import('./components/WikiView').then((m) => ({ default: m.WikiView })));
const SourcesScraperView = lazy(() => import('./components/SourcesScraperView').then((m) => ({ default: m.SourcesScraperView })));
const VisualGuideDrawer = lazy(() => import('./components/VisualGuideDrawer').then((m) => ({ default: m.VisualGuideDrawer })));
const CreditsLegalModal = lazy(() => import('./components/CreditsLegalModal').then((m) => ({ default: m.CreditsLegalModal })));

const LazyPanelFallback = () => (
  <div className="bg-surface border border-line rounded-xl p-6 text-xs font-mono text-muted animate-pulse">
    Loading studio workspace...
  </div>
);

export default function App() {
  const s = useStudioState();
  const { theme, setTheme } = useThemeMode();
  const [modDrawerOpen, setModDrawerOpen] = useState(false);
  const [repoDrawerOpen, setRepoDrawerOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [bracketWinners, setBracketWinners] = useState<BracketWinnerRecord[]>(() => loadBracketWinners());
  const [repoWinnersOnly, setRepoWinnersOnly] = useState<boolean>(() => loadRepoWinnersFilter());
  const { switches: rawSwitches, sources, snapshotBuiltAt, syncNotice, handleScrapeSource, handleImportPack } = useCatalogSync(s.setActiveSwitchId);
  const dedupe = useMemo(() => cullDuplicateSwitches(rawSwitches), [rawSwitches]);
  const switches = dedupe.switches;
  const { active: activeSwitches, quarantined: quarantinedSwitches } = useMemo(
    () => partitionQuarantinedSwitches(switches),
    [switches]
  );
  const bracketWinnerMap = useMemo(() => buildBracketWinnerWinMap(bracketWinners), [bracketWinners]);

  useEffect(() => {
    saveRepoWinnersFilter(repoWinnersOnly);
    if (s.activeTab === 'repository') syncRepoWinnersQueryParam(repoWinnersOnly);
  }, [repoWinnersOnly, s.activeTab]);

  const handleRecordBracketWinner = (input: BracketWinnerInput) => {
    setBracketWinners((prev) => {
      const next = recordBracketWinner(prev, input);
      saveBracketWinners(next);
      return next;
    });
  };

  const handleUndoBracketWinner = (switchId: string) => {
    setBracketWinners((prev) => {
      const next = unrecordBracketWinner(prev, switchId);
      saveBracketWinners(next);
      return next;
    });
  };

  const handleRemoveBracketWinner = (switchId: string) => {
    setBracketWinners((prev) => {
      const next = removeBracketWinner(prev, switchId);
      saveBracketWinners(next);
      return next;
    });
  };

  const handleClearAllBracketWinners = () => {
    setBracketWinners([]);
    saveBracketWinners([]);
  };

  const handleViewWinnersInRepo = () => {
    setRepoWinnersOnly(true);
    saveRepoWinnersFilter(true);
    s.setActiveTab('repository');
    syncRepoWinnersQueryParam(true);
  };

  const activeSwitch = useMemo(() => {
    const direct = switches.find((sw) => sw.id === s.activeSwitchId);
    if (direct) return direct;
    const rawMatch = rawSwitches.find((sw) => sw.id === s.activeSwitchId);
    if (rawMatch) return rawMatch;
    const redirectedId = dedupe.idRedirectMap.get(s.activeSwitchId);
    return (redirectedId ? switches.find((sw) => sw.id === redirectedId) : undefined) || switches[0];
  }, [switches, rawSwitches, dedupe.idRedirectMap, s.activeSwitchId]);

  const compareSlotMap = useMemo(() => getCompareSlotLabelMap(s.compare, activeSwitches), [s.compare, activeSwitches]);
  const audio = useStudioAudio(activeSwitch, s.activeProviderId, s.mods, s.activeTab, s.setActiveSwitchId, s.setActiveProviderId);
  const isStudioWorkspace = s.activeTab === 'repository' || s.activeTab === 'compare' || s.activeTab === 'playground';

  const applySurpriseRecipe = (sw: SwitchProfile, recipe: SurpriseModRecipe, jumpToRepo = false) => {
    const nextMods = { ...recipe.mods, bypassed: false };
    s.setActiveSwitchId(sw.id);
    s.setMods(nextMods);
    s.setActiveSurprise(recipe);
    if (jumpToRepo) {
      s.setActiveTab('repository');
      setRepoDrawerOpen(true);
    }
    acousticEngine.playAuditionCycle(sw, nextMods, audio.getProviderFor(sw));
  };

  return (
    <div className="min-h-screen studio-ambient-canvas text-ink flex flex-col">
      <AppHeader
        activeTab={s.activeTab}
        theme={theme}
        onSelectTheme={setTheme}
        onSelectTab={s.setActiveTab}
        onAuditionActive={() => audio.handleAudition(activeSwitch)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {isStudioWorkspace && (
          <StudioToolbar
            activeTab={s.activeTab}
            showCostPredictor={s.showCostPredictor}
            onOpenPreferences={() => s.setPreferencesOpen(true)}
            onOpenModulator={() => setModDrawerOpen(true)}
            onToggleCostPredictor={s.handleToggleCostPredictor}
            onOpenVisualGuide={s.openVisualGuide}
            onOpenWiki={() => s.setActiveTab('wiki')}
            onOpenSources={() => s.setActiveTab('sources')}
          />
        )}

        {s.activeTab === 'home' && (
          <HomeOverview
            switches={activeSwitches}
            rawCount={dedupe.rawCount}
            quarantinedCount={quarantinedSwitches.length}
            baselineId={s.baselineId}
            onOpenPreferences={() => s.setPreferencesOpen(true)}
            onAudition={(sw) => audio.handleAudition(sw)}
            onStemDown={(sw) => audio.handleStemDown(sw, 'alpha')}
            onStemUp={(sw) => audio.handleStemUp(sw, 'alpha')}
            onOpenDailySurprise={(sw, recipe) => applySurpriseRecipe(sw, recipe, true)}
            onNavigate={s.setActiveTab}
            onOpenVisualGuide={s.openVisualGuide}
          />
        )}

        {s.activeTab !== 'home' && (
          <div className="@container/workspace min-w-0">
            <Suspense fallback={<LazyPanelFallback />}>
              {s.activeTab === 'repository' && (
                <RepositorySection
                  switches={switches}
                  rawSwitches={rawSwitches}
                  dedupe={dedupe}
                  activeSwitch={activeSwitch}
                  activeProviderId={s.activeProviderId}
                  drawerOpen={repoDrawerOpen}
                  onOpenDrawer={() => setRepoDrawerOpen(true)}
                  onCloseDrawer={() => setRepoDrawerOpen(false)}
                  favorites={s.favorites}
                  compareSlotMap={compareSlotMap}
                  mods={s.mods}
                  savedPresets={s.savedPresets}
                  baselineId={s.baselineId}
                  activeSurprise={s.activeSurprise}
                  showCostPredictor={s.showCostPredictor}
                  onChangeBaseline={s.handleSetBaseline}
                  onChangeMods={s.setMods}
                  onSavePreset={(name) => s.handleSavePreset(name)}
                  onDeletePreset={s.handleDeletePreset}
                  onSelectSwitch={(id) => { s.setActiveSurprise(null); s.setActiveSwitchId(id); }}
                  onSelectProvider={s.setActiveProviderId}
                  onAudition={audio.handleAudition}
                  onTypingBurst={audio.handleTypingBurst}
                  onStemDown={() => audio.handleStemDown(activeSwitch, 'alpha')}
                  onStemUp={() => audio.handleStemUp(activeSwitch, 'alpha')}
                  onToggleFavorite={s.handleToggleFavorite}
                  onToggleCompare={(id) => s.setCompare((p) => toggleCompareSwitch(p, id, switches))}
                  onComparePair={(aId, bId) => {
                    s.setCompare((p) => {
                      const slots = normalizeCompareSlots(p, switches);
                      slots[0] = { ...slots[0], switchId: aId, vacant: false };
                      slots[1] = { ...slots[1], switchId: bId, vacant: false };
                      return syncCompareAligned(p, slots, switches);
                    });
                    s.setActiveTab('compare');
                  }}
                  onSurpriseMe={() => {
                    const randomSw = pickRandomSwitches(activeSwitches, 1, [activeSwitch.id])[0] || activeSwitches[0] || activeSwitch;
                    applySurpriseRecipe(randomSw, generateSurpriseModRecipe(), false);
                  }}
                  onSaveSurprisePreset={(recipe) => s.handleSavePreset(`${activeSwitch.name.split(' ')[0]} · ${recipe.name}`, recipe.mods)}
                  onDismissSurprise={() => s.setActiveSurprise(null)}
                  lockedExtendedCount={sources.filter((src) => src.tier === 'extended' && !src.unlocked).length}
                  onUnlockExtended={() => handleScrapeSource('tier-extended', 'extended')}
                  onOpenSources={() => s.setActiveTab('sources')}
                  onOpenVisualGuide={s.openVisualGuide}
                  winnersOnly={repoWinnersOnly}
                  bracketWinnerMap={bracketWinnerMap}
                  onToggleWinnersOnly={() => setRepoWinnersOnly((p) => !p)}
                  onResetWinnersOnly={() => setRepoWinnersOnly(false)}
                  onRemoveWinner={handleRemoveBracketWinner}
                  onClearAllWinners={handleClearAllBracketWinners}
                  onOpenCompareLab={() => s.setActiveTab('compare')}
                />
              )}

              {s.activeTab === 'compare' && (
                <CompareLabView
                  switches={activeSwitches}
                  allSwitches={switches}
                  compare={s.compare}
                  mods={s.mods}
                  savedPresets={s.savedPresets}
                  showCostPredictor={s.showCostPredictor}
                  onUpdateCompare={s.setCompare}
                  onSavePreset={s.handleSavePreset}
                  onDeletePreset={s.handleDeletePreset}
                  onAudition={audio.handleAudition}
                  onTypingBurst={audio.handleTypingBurst}
                  onBracketWinner={handleRecordBracketWinner}
                  onUndoBracketWinner={handleUndoBracketWinner}
                  onViewWinnersInRepo={handleViewWinnersInRepo}
                  onOpenVisualGuide={s.openVisualGuide}
                />
              )}

              {s.activeTab === 'playground' && (
                <TypingPlaygroundView
                  switches={activeSwitches}
                  playgroundIds={s.playgroundIds}
                  activeSwitch={activeSwitch}
                  mods={s.mods}
                  baselineId={s.baselineId}
                  showCostPredictor={s.showCostPredictor}
                  onChangeBaseline={s.handleSetBaseline}
                  onToggleBypass={s.handleToggleBypass}
                  onSelectSwitch={(id, silent) => {
                    const nextSw = switches.find((sw) => sw.id === id);
                    if (nextSw && !silent) audio.handleAudition(nextSw);
                    else s.setActiveSwitchId(id);
                  }}
                  onUpdatePlaygroundIds={s.setPlaygroundIds}
                  onChangeMods={s.setMods}
                  onAudition={(sw, modsOverride) => audio.handleAudition(sw, undefined, modsOverride)}
                  onTypingBurst={(sw, modsOverride) => audio.handleTypingBurst(sw, undefined, modsOverride)}
                  onKeyDownSound={(role, modsOverride) => audio.handleStemDown(activeSwitch, role, modsOverride)}
                  onKeyUpSound={(role, modsOverride) => audio.handleStemUp(activeSwitch, role, modsOverride)}
                />
              )}

              {s.activeTab === 'quiz' && (
                <FindYourSwitchQuiz
                  switches={activeSwitches}
                  onAudition={(sw) => audio.handleAudition(sw)}
                  onTypingBurst={(sw) => audio.handleTypingBurst(sw)}
                  onApplySwitchAndMods={(sw, suggestedMods, options) => {
                    s.setActiveSwitchId(sw.id);
                    s.ensureInPlayground(sw.id);
                    const nextMods = s.applyModsOrDefault(suggestedMods);
                    if (options?.savePresetName) s.handleSavePreset(options.savePresetName, nextMods);
                    s.setActiveTab(options?.targetTab || 'repository');
                    if (!options?.targetTab || options.targetTab === 'repository') setRepoDrawerOpen(true);
                    acousticEngine.playTypingBurst(sw, nextMods, audio.getProviderFor(sw));
                  }}
                  onCompareTopTwo={(swA, swB) => {
                    s.setCompare((p) => {
                      const slots = normalizeCompareSlots(p, switches);
                      slots[0] = { ...slots[0], switchId: swA.id, vacant: false };
                      slots[1] = { ...slots[1], switchId: swB.id, vacant: false };
                      return syncCompareAligned(p, slots, switches);
                    });
                    s.setActiveTab('compare');
                  }}
                />
              )}

              {s.activeTab === 'wiki' && (
                <WikiView
                  switches={activeSwitches}
                  onNavigate={s.setActiveTab}
                  onOpenVisualGuide={s.openVisualGuide}
                />
              )}

              {s.activeTab === 'sources' && (
                <SourcesScraperView
                  sources={sources}
                  switches={activeSwitches}
                  quarantinedCount={quarantinedSwitches.length}
                  rawCount={dedupe.rawCount}
                  culledCount={dedupe.culledCount}
                  snapshotBuiltAt={snapshotBuiltAt}
                  syncNotice={syncNotice}
                  onScrapeSource={handleScrapeSource}
                  onImportPack={handleImportPack}
                  onOpenCredits={() => setCreditsOpen(true)}
                />
              )}
            </Suspense>
          </div>
        )}
      </main>

      <MobileModSheet
        open={(s.activeTab === 'compare' || s.activeTab === 'playground') && modDrawerOpen}
        activeSwitchName={activeSwitch.name}
        activeSwitch={activeSwitch}
        mods={s.mods}
        showCostPredictor={s.showCostPredictor}
        savedPresets={s.savedPresets}
        onClose={() => setModDrawerOpen(false)}
        onChange={s.setMods}
        onSavePreset={(name) => s.handleSavePreset(name)}
        onDeletePreset={s.handleDeletePreset}
        onTestSound={() => audio.handleAudition(activeSwitch)}
        onTestSpacebar={() => acousticEngine.playAuditionCycle(activeSwitch, s.mods, audio.getProviderFor(activeSwitch), 'space')}
        onOpenVisualGuide={s.openVisualGuide}
      />

      <PreferencesModal
        open={s.preferencesOpen}
        isFirstVisit={!s.isCalibrated}
        baselineId={s.baselineId}
        theme={theme}
        showCostPredictor={s.showCostPredictor}
        onChangeBaseline={s.handleSetBaseline}
        onSelectTheme={setTheme}
        onToggleCostPredictor={s.handleToggleCostPredictor}
        onFinish={s.handleCompletePreferences}
        onClose={s.handleDismissPreferences}
      />

      <Suspense fallback={null}>
        {s.visualGuide.open && (
          <VisualGuideDrawer open={s.visualGuide.open} initialTopic={s.visualGuide.topic} onClose={() => s.setVisualGuide((p) => ({ ...p, open: false }))} />
        )}
        {creditsOpen && <CreditsLegalModal open={creditsOpen} onClose={() => setCreditsOpen(false)} />}
      </Suspense>
      <StudioFooter
        onOpenWiki={() => s.setActiveTab('wiki')}
        onOpenGuide={s.openVisualGuide}
        onOpenSources={() => s.setActiveTab('sources')}
        onOpenCredits={() => setCreditsOpen(true)}
      />
      <MobileBottomNav activeTab={s.activeTab} onSelectTab={s.setActiveTab} />
    </div>
  );
}
