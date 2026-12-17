import { useCallback, useEffect, useState } from 'react';
import { acousticEngine } from '../audio/acousticEngine';
import type { ActiveTab } from '../components/AppHeader';
import type { ComfortSetupResult } from '../components/ComfortSetupCard';
import type { VisualDemoTopic } from '../components/FeatureVisualDemos';
import type { SurpriseModRecipe } from '../data/surpriseModPool';
import { DEFAULT_MOD_RACK, INITIAL_SWITCHES } from '../data/switches';
import type { BaselineId, CompareState, ComplexityLevel, ModRackState, SavedModPreset } from '../types/switch';
import {
  loadActiveMods, loadBaselineId, loadComfortCalibrated, loadCompareState, loadComplexityLevel,
  loadFavorites, loadPlaygroundCompareIds, loadSavedPresets, loadShowCostPredictor, loadShowModRack, loadShowVisualizers,
  saveActiveMods, saveBaselineId, saveComfortCalibrated, saveCompareState, saveComplexityLevel,
  saveFavorites, saveModPresets, savePlaygroundCompareIds, saveShowCostPredictor, saveShowModRack, saveShowVisualizers,
} from '../utils/storage';
import { parseTabFromLocation, syncSeoForTab, TAB_SEO_META } from '../utils/seoMeta';

const DEFAULT_PLAYGROUND_IDS = [INITIAL_SWITCHES[0].id, INITIAL_SWITCHES[2].id, INITIAL_SWITCHES[3].id];

export function useStudioState() {
  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => parseTabFromLocation());
  const [isCalibrated, setIsCalibrated] = useState<boolean>(() => loadComfortCalibrated());
  const [complexity, setComplexity] = useState<ComplexityLevel>(() => loadComplexityLevel());
  const [baselineId, setBaselineId] = useState<BaselineId>(() => loadBaselineId());
  const [showModRackDrawer, setShowModRackDrawer] = useState<boolean>(() => loadShowModRack(loadComplexityLevel() !== 'simple'));
  const [showVisualizers, setShowVisualizers] = useState<boolean>(() => loadShowVisualizers(true));
  const [showCostPredictor, setShowCostPredictor] = useState<boolean>(() => loadShowCostPredictor());
  const [activeSwitchId, setActiveSwitchId] = useState<string>(INITIAL_SWITCHES[0].id);
  const [activeProviderId, setActiveProviderId] = useState<string>('keybumps-studio');
  const [mods, setMods] = useState<ModRackState>(() => loadActiveMods());
  const [savedPresets, setSavedPresets] = useState<SavedModPreset[]>(() => loadSavedPresets());
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [compare, setCompare] = useState<CompareState>(() => loadCompareState(INITIAL_SWITCHES[0].id, INITIAL_SWITCHES[1].id));
  const [playgroundIds, setPlaygroundIds] = useState<string[]>(() => loadPlaygroundCompareIds(DEFAULT_PLAYGROUND_IDS));
  const [visualGuide, setVisualGuide] = useState<{ open: boolean; topic: VisualDemoTopic }>({ open: false, topic: 'pe-foam' });
  const [activeSurprise, setActiveSurprise] = useState<SurpriseModRecipe | null>(null);

  const setActiveTab = useCallback((nextTab: ActiveTab) => {
    setActiveTabState(nextTab);
    if (typeof window !== 'undefined') {
      const targetPath = TAB_SEO_META[nextTab]?.path || '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ tab: nextTab }, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    syncSeoForTab(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => setActiveTabState(parseTabFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => { acousticEngine.applyMods(mods); saveActiveMods(mods); }, [mods]);
  useEffect(() => { saveCompareState(compare); }, [compare]);
  useEffect(() => { savePlaygroundCompareIds(playgroundIds); }, [playgroundIds]);

  const openVisualGuide = useCallback((topic: VisualDemoTopic) => setVisualGuide({ open: true, topic }), []);

  const handleSetBaseline = (id: BaselineId) => {
    setBaselineId(id);
    saveBaselineId(id);
  };

  const handleSetComplexity = (level: ComplexityLevel) => {
    setComplexity(level);
    saveComplexityLevel(level);
    const modEnabled = level !== 'simple';
    setShowModRackDrawer(modEnabled);
    setShowVisualizers(true);
    saveShowModRack(modEnabled);
    saveShowVisualizers(true);
  };

  const handleApplyComfortSetup = (setup: ComfortSetupResult, navigateTo?: 'repository' | 'quiz') => {
    setComplexity(setup.complexity);
    setShowVisualizers(setup.showVisualizers);
    setShowModRackDrawer(setup.showModRack);
    setIsCalibrated(true);
    saveComplexityLevel(setup.complexity);
    saveShowVisualizers(setup.showVisualizers);
    saveShowModRack(setup.showModRack);
    saveComfortCalibrated(true);
    if (navigateTo) setActiveTab(navigateTo);
  };

  const handleToggleBypass = () => setMods((prev) => ({ ...prev, bypassed: !prev.bypassed }));

  const handleToggleCostPredictor = () => {
    setShowCostPredictor((prev) => {
      const next = !prev;
      saveShowCostPredictor(next);
      return next;
    });
  };

  const handleSavePreset = (name: string, modsOverride?: ModRackState) => {
    const nextMods = modsOverride ? { ...modsOverride } : { ...mods };
    const next = [{ id: `preset-${Date.now()}`, name, createdAt: new Date().toISOString(), mods: nextMods }, ...savedPresets.filter((p) => p.name !== name)];
    setSavedPresets(next);
    saveModPresets(next);
  };

  const handleDeletePreset = (id: string) => {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    saveModPresets(next);
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  };

  const ensureInPlayground = useCallback((id: string) => {
    setPlaygroundIds((prev) => {
      if (prev.includes(id)) return prev;
      if (prev.length < 6) return [...prev, id];
      return [...prev.slice(0, 5), id];
    });
  }, []);

  const applyModsOrDefault = (suggested?: Partial<ModRackState>) => {
    const nextMods = suggested ? { ...DEFAULT_MOD_RACK, ...suggested } : mods;
    if (suggested) setMods(nextMods);
    return nextMods;
  };

  return {
    activeTab, setActiveTab, isCalibrated, setIsCalibrated, complexity, baselineId, handleSetBaseline,
    showModRackDrawer, setShowModRackDrawer, showVisualizers, setShowVisualizers, showCostPredictor, handleToggleCostPredictor,
    activeSwitchId, setActiveSwitchId, activeProviderId, setActiveProviderId,
    mods, setMods, handleToggleBypass, savedPresets, favorites, compare, setCompare,
    playgroundIds, setPlaygroundIds, ensureInPlayground, activeSurprise, setActiveSurprise,
    visualGuide, setVisualGuide, openVisualGuide,
    handleSetComplexity, handleApplyComfortSetup, handleSavePreset, handleDeletePreset, handleToggleFavorite, applyModsOrDefault,
  };
}
