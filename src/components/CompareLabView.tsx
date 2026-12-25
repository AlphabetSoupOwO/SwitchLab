import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCompareFft } from '../hooks/useCompareFft';
import type { CompareSlotConfig, CompareState, ModRackState, SavedModPreset, SwitchProfile } from '../types/switch';
import {
  MAX_COMPARE_SLOTS, SLOT_COLORS, createSlotUid, findMatchingProvider, getStrictSourceKey, normalizeCompareSlots,
  resolveCompareSlots, summarizeCompareSourceParity, syncCompareAligned, syncCompareWithSlots,
} from '../utils/compareSlots';
import { estimateSpectrumCurve } from '../utils/spectrumEstimate';
import { excludeQuarantinedSwitches, isQuarantinedSwitch } from '../utils/switchQuarantine';
import { pickRandomSwitches } from '../utils/surpriseRecipes';
import type { BracketState } from '../types/bracket';
import { loadSavedBracket } from '../utils/bracketEngine';
import type { BracketWinnerInput } from '../utils/bracketWinners';
import { CompareBlindTestPanel } from './compare/CompareBlindTestPanel';
import { CompareBracketView } from './compare/CompareBracketView';
import { CompareChartsGrid } from './compare/CompareChartsGrid';
import { CompareControlBar } from './compare/CompareControlBar';
import { CompareMetricsTable } from './compare/CompareMetricsTable';
import { CompareModeToggle, type CompareLabMode } from './compare/CompareModeToggle';
import { CompareRadarChart } from './compare/CompareRadarChart';
import { CompareSlotCard } from './compare/CompareSlotCard';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { SwitchPickerModal } from './picker/SwitchPickerModal';

interface CompareLabViewProps {
  switches: SwitchProfile[];
  allSwitches?: SwitchProfile[];
  compare: CompareState;
  mods: ModRackState;
  savedPresets: SavedModPreset[];
  showCostPredictor?: boolean;
  onUpdateCompare: (next: CompareState) => void;
  onSavePreset?: (name: string, modsOverride?: ModRackState) => void;
  onDeletePreset?: (id: string) => void;
  onAudition: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
  onBracketWinner?: (winner: BracketWinnerInput) => void;
  onUndoBracketWinner?: (switchId: string) => void;
  onViewWinnersInRepo?: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function CompareLabView({
  switches, allSwitches, compare, mods, savedPresets, showCostPredictor = false, onUpdateCompare, onSavePreset, onDeletePreset,
  onAudition, onTypingBurst, onBracketWinner, onUndoBracketWinner, onViewWinnersInRepo, onOpenVisualGuide,
}: CompareLabViewProps) {
  const activePool = useMemo(() => excludeQuarantinedSwitches(switches), [switches]);
  const slotLookupPool = allSwitches ?? switches;
  const [labMode, setLabMode] = useState<CompareLabMode>('grid');
  const [bracketState, setBracketState] = useState<BracketState | null>(() => loadSavedBracket());
  const [showCharts, setShowCharts] = useState(false);
  const [showSpecTable, setShowSpecTable] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [blindOrder, setBlindOrder] = useState<number[]>([0, 1]);
  const [blindPick, setBlindPick] = useState<string | null>(null);
  const [addPickerOpen, setAddPickerOpen] = useState(false);
  const [isSequencing, setIsSequencing] = useState(false);
  const seqTimersRef = useRef<number[]>([]);
  const { liveFfts, liveFftModes, auditionSlot } = useCompareFft(onAudition);

  const stopSequence = () => {
    seqTimersRef.current.forEach((id) => window.clearTimeout(id));
    seqTimersRef.current = [];
    setIsSequencing(false);
  };
  useEffect(() => () => stopSequence(), []);

  const rawSlots = useMemo(() => normalizeCompareSlots(compare, slotLookupPool), [compare, slotLookupPool]);
  const { slots: resolvedSlots, sourcePlan } = useMemo(
    () => resolveCompareSlots(rawSlots, slotLookupPool, mods, compare.lockSameProvider, true, Boolean(compare.rejectDspFallback)),
    [rawSlots, slotLookupPool, mods, compare.lockSameProvider, compare.rejectDspFallback]
  );

  const slotA = resolvedSlots[0];
  const targetProvider = slotA?.effectiveProvider;
  const targetProviderId = targetProvider?.providerId || '';
  const matchingSwitches = useMemo(() => {
    if (!targetProviderId || !targetProvider) return switches;
    const filtered = switches.filter((s) =>
      targetProviderId === 'switchlab-dsp'
        ? s.providers.some((p) => p.providerId === 'switchlab-dsp')
        : Boolean(findMatchingProvider(s, targetProvider))
    );
    return filtered.length > 0 ? filtered : switches;
  }, [switches, targetProvider, targetProviderId]);

  const sourceParity = useMemo(() => summarizeCompareSourceParity(resolvedSlots), [resolvedSlots]);
  const isAllSameSource = sourceParity.isExactMatch;
  const hasSameSwitchVariants = new Set(resolvedSlots.map((s) => s.sw.id)).size < resolvedSlots.length;

  const blindEligibleSlots = useMemo(
    () => resolvedSlots.filter((s) => !isQuarantinedSwitch(s.sw)),
    [resolvedSlots]
  );
  const blindExcludedCount = resolvedSlots.length - blindEligibleSlots.length;
  const [blindReplacementIds, setBlindReplacementIds] = useState<string[]>([]);

  const blindSourceSlots = useMemo(() => {
    if (blindEligibleSlots.length >= 2) return blindEligibleSlots;
    const needed = Math.max(0, 2 - blindEligibleSlots.length);
    const usedIds = new Set(blindEligibleSlots.map((s) => s.sw.id));
    const replacements = blindReplacementIds
      .map((id) => activePool.find((sw) => sw.id === id))
      .filter((sw): sw is SwitchProfile => Boolean(sw && !usedIds.has(sw.id)))
      .slice(0, needed);
    const fallbackPool = replacements.length < needed
      ? [...replacements, ...activePool.filter((sw) => !usedIds.has(sw.id) && !replacements.some((r) => r.id === sw.id)).slice(0, needed - replacements.length)]
      : replacements;
    const filled = fallbackPool.map((sw, idx) => ({
      uid: `blind-sub-${sw.id}-${idx}`,
      sw,
      effectiveProvider: sw.providers[0],
      effectiveMods: mods,
      modSummary: mods.bypassed ? 'Stock' : 'Global Mods',
    }));
    return [
      ...blindEligibleSlots.map((s) => ({
        uid: s.uid,
        sw: s.sw,
        effectiveProvider: s.effectiveProvider,
        effectiveMods: s.effectiveMods,
        modSummary: s.modSummary,
      })),
      ...filled,
    ];
  }, [blindEligibleSlots, blindReplacementIds, activePool, mods]);

  const startNewBlindRound = (count = Math.max(2, blindEligibleSlots.length)) => {
    const safeCount = Math.max(1, count);
    if (blindEligibleSlots.length < 2) {
      const excludeIds = blindEligibleSlots.map((s) => s.sw.id);
      const picked = pickRandomSwitches(activePool, 2 - blindEligibleSlots.length, excludeIds);
      setBlindReplacementIds(picked.map((sw) => sw.id));
    } else {
      setBlindReplacementIds([]);
    }
    const order = Array.from({ length: safeCount }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    setBlindOrder(order);
    setBlindPick(null);
  };

  useEffect(() => {
    if (blindOrder.length !== blindSourceSlots.length) startNewBlindRound(blindSourceSlots.length);
  }, [blindSourceSlots.length, blindOrder.length]);

  const blindEntries = useMemo(() => {
    const validOrder = blindOrder.length === blindSourceSlots.length ? blindOrder : blindSourceSlots.map((_, i) => i);
    return validOrder.map((slotIdx, pos) => {
      const item = blindSourceSlots[slotIdx] || blindSourceSlots[0];
      return {
        uid: item.uid, mysteryLabel: `#${pos + 1}`, keyHint: String(pos + 1),
        color: SLOT_COLORS[pos % SLOT_COLORS.length], sw: item.sw, prov: item.effectiveProvider,
        mods: item.effectiveMods, modSummary: item.modSummary,
      };
    });
  }, [blindOrder, blindSourceSlots]);

  useEffect(() => {
    if (labMode !== 'grid') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.repeat) return;
      const idx = Number(e.key) - 1;
      const limit = blindMode ? blindEntries.length : resolvedSlots.length;
      if (!Number.isInteger(idx) || idx < 0 || idx >= limit) return;
      if (blindMode) {
        const entry = blindEntries[idx];
        if (entry) auditionSlot(entry.uid, entry.sw, entry.prov?.providerId, entry.mods);
      } else {
        const slot = resolvedSlots[idx];
        if (slot) auditionSlot(slot.uid, slot.sw, slot.effectiveProvider?.providerId, slot.effectiveMods);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [labMode, resolvedSlots, blindEntries, blindMode, auditionSlot]);

  const playSequence = () => {
    if (isSequencing) return stopSequence();
    stopSequence();
    setIsSequencing(true);
    const list = blindMode
      ? blindEntries.map((e) => ({ uid: e.uid, sw: e.sw, pid: e.prov?.providerId, m: e.mods }))
      : resolvedSlots.map((s) => ({ uid: s.uid, sw: s.sw, pid: s.effectiveProvider?.providerId, m: s.effectiveMods }));
    list.forEach((item, idx) => {
      const t = window.setTimeout(() => {
        auditionSlot(item.uid, item.sw, item.pid, item.m);
        if (idx === list.length - 1) seqTimersRef.current.push(window.setTimeout(() => setIsSequencing(false), 380));
      }, idx * 420);
      seqTimersRef.current.push(t);
    });
  };

  const updateSlot = (uid: string, patch: Partial<CompareSlotConfig>, extraCompare?: Partial<CompareState>) => {
    const normalizedPatch = 'switchId' in patch && !('providerId' in patch) ? { ...patch, providerId: '' } : patch;
    const next = rawSlots.map((s) => (s.uid === uid ? { ...s, ...normalizedPatch, vacant: false } : s));
    if ('switchId' in patch) {
      onUpdateCompare(syncCompareAligned(compare, next, slotLookupPool, extraCompare));
    } else {
      onUpdateCompare(syncCompareWithSlots(compare, next, extraCompare));
    }
  };

  const handleChangeProvider = (uid: string, providerId: string) => {
    if (!compare.lockSameProvider) {
      updateSlot(uid, { providerId });
      return;
    }
    const targetSlot = resolvedSlots.find((s) => s.uid === uid);
    const chosen = targetSlot?.sw.providers.find((p) => p.providerId === providerId);
    const allSupportProvider =
      providerId === 'switchlab-dsp'
        ? resolvedSlots.every((s) => s.sw.providers.some((p) => p.providerId === 'switchlab-dsp'))
        : Boolean(chosen && resolvedSlots.every((s) => Boolean(findMatchingProvider(s.sw, chosen))));
    if (allSupportProvider) {
      const next = rawSlots.map((s) => ({ ...s, providerId, vacant: false }));
      const extra = providerId === 'switchlab-dsp' ? { rejectDspFallback: false } : undefined;
      onUpdateCompare(syncCompareWithSlots(compare, next, extra));
      return;
    }
    const rejectedDsp = sourcePlan?.mode === 'dsp-fallback' && providerId !== 'switchlab-dsp';
    updateSlot(uid, { providerId }, { lockSameProvider: false, ...(rejectedDsp ? { rejectDspFallback: true } : {}) });
  };

  const addSlot = (switchId: string) => {
    if (rawSlots.length >= MAX_COMPARE_SLOTS) return;
    const next = [...rawSlots, { uid: createSlotUid(), switchId, providerId: '', modsOverride: null }];
    onUpdateCompare(syncCompareAligned(compare, next, slotLookupPool));
  };

  const cloneSlot = (source: CompareSlotConfig, effectiveProviderId?: string) => {
    if (rawSlots.length >= MAX_COMPARE_SLOTS) return;
    const clone: CompareSlotConfig = {
      uid: createSlotUid(),
      switchId: source.switchId,
      providerId: source.providerId || effectiveProviderId || '',
      modsOverride: source.modsOverride ? { ...source.modsOverride } : null,
    };
    onUpdateCompare(syncCompareAligned(compare, [...rawSlots, clone], slotLookupPool));
  };

  const chartItems = useMemo(
    () => resolvedSlots.map((s) => ({
      uid: s.uid, label: s.label, color: s.color, sw: s.sw,
      spectrum: estimateSpectrumCurve(s.sw, s.effectiveMods), liveFft: liveFfts[s.uid],
      liveFftMode: liveFftModes[s.uid],
      springSwapWeight: !s.effectiveMods.bypassed ? s.effectiveMods.springSwapWeight : null,
    })),
    [resolvedSlots, liveFfts, liveFftModes]
  );

  const handleRandomMix = (requestedCount: number) => {
    stopSequence();
    const count = Math.max(1, Math.min(requestedCount, activePool.length, MAX_COMPARE_SLOTS));
    let picked: SwitchProfile[];
    let forcedProviderId = '';

    if (compare.lockSameProvider) {
      const preferredPool = targetProviderId && targetProviderId !== 'switchlab-dsp' && targetProvider
        ? activePool.filter((s) => Boolean(findMatchingProvider(s, targetProvider)))
        : [];
      if (preferredPool.length >= count) {
        forcedProviderId = targetProviderId;
        picked = pickRandomSwitches(preferredPool, count);
      } else {
        const providerBuckets = new Map<string, { providerId: string; list: SwitchProfile[] }>();
        for (const sw of activePool) {
          for (const p of sw.providers) {
            if (p.providerId === 'switchlab-dsp' || p.providerId === 'keybumps-studio' || !p.audioUrl) continue;
            const key = getStrictSourceKey(p);
            const bucket = providerBuckets.get(key);
            if (bucket) {
              if (!bucket.list.includes(sw)) bucket.list.push(sw);
            } else {
              providerBuckets.set(key, { providerId: p.providerId, list: [sw] });
            }
          }
        }
        const candidates = Array.from(providerBuckets.values())
          .filter((entry) => entry.list.length >= count)
          .sort((a, b) => b.list.length - a.list.length);
        const fallback = candidates[0];
        if (fallback) {
          forcedProviderId = fallback.providerId;
          picked = pickRandomSwitches(fallback.list, count);
        } else {
          // Never shrink active slots to a partial strict-source pool; keep all `count` slots on DSP fallback.
          forcedProviderId = 'switchlab-dsp';
          picked = pickRandomSwitches(activePool, count);
        }
      }
    } else {
      picked = pickRandomSwitches(activePool, count);
    }

    const nextSlots: CompareSlotConfig[] = picked.map((sw) => ({
      uid: createSlotUid(),
      switchId: sw.id,
      providerId: forcedProviderId,
      modsOverride: null,
    }));
    const extraCompare = forcedProviderId === 'switchlab-dsp' ? { rejectDspFallback: false } : undefined;
    const updated = syncCompareAligned(compare, nextSlots, switches, extraCompare);
    onUpdateCompare(updated);
    if (blindMode) startNewBlindRound(nextSlots.length);
    if (picked[0]) {
      const effectivePid = updated.slots?.[0]?.providerId || picked[0].providers[0]?.providerId;
      auditionSlot(nextSlots[0].uid, picked[0], effectivePid, mods);
    }
  };

  const handleLoadWinnerToSlotA = (switchId: string) => {
    const next = rawSlots.map((s, idx) => (idx === 0 ? { ...s, switchId, vacant: false } : s));
    onUpdateCompare(syncCompareAligned(compare, next, switches));
    setLabMode('grid');
  };

  return (
    <div className="space-y-4">
      <CompareModeToggle
        mode={labMode}
        hasActiveBracket={Boolean(bracketState && !bracketState.completed)}
        onChange={(next) => { stopSequence(); setLabMode(next); }}
      />

      {labMode === 'bracket' ? (
        <CompareBracketView
          switches={switches}
          globalMods={mods}
          savedPresets={savedPresets}
          lockSameProvider={compare.lockSameProvider}
          rejectDspFallback={Boolean(compare.rejectDspFallback)}
          showCostPredictor={showCostPredictor}
          bracket={bracketState}
          onChangeBracket={setBracketState}
          onToggleLockSameProvider={() => {
            if (!compare.lockSameProvider) {
              onUpdateCompare(syncCompareAligned(compare, rawSlots, slotLookupPool, { lockSameProvider: true, rejectDspFallback: false }));
            } else {
              onUpdateCompare({ ...compare, lockSameProvider: false });
            }
          }}
          onRejectDspFallback={() => onUpdateCompare(syncCompareAligned(compare, rawSlots, slotLookupPool, { rejectDspFallback: true }))}
          onAllowDspFallback={() => onUpdateCompare(syncCompareAligned(compare, rawSlots, slotLookupPool, { rejectDspFallback: false }))}
          onLoadWinnerToSlotA={handleLoadWinnerToSlotA}
          onBracketWinner={onBracketWinner}
          onUndoBracketWinner={onUndoBracketWinner}
          onViewWinnersInRepo={onViewWinnersInRepo}
          onAudition={onAudition}
          onTypingBurst={onTypingBurst}
          onSavePreset={onSavePreset}
          onDeletePreset={onDeletePreset}
          onOpenVisualGuide={onOpenVisualGuide}
        />
      ) : (
        <>
      <CompareControlBar
        slotCount={blindMode ? blindEntries.length : resolvedSlots.length} maxSlots={MAX_COMPARE_SLOTS} lockSameProvider={compare.lockSameProvider}
        blindMode={blindMode} isAllSameSource={isAllSameSource} hasSameSwitchVariants={hasSameSwitchVariants}
        isSequencing={isSequencing} matchingCount={matchingSwitches.length} providerA={slotA.effectiveProvider}
        sourcePlan={sourcePlan} sourceParity={sourceParity}
        onAddSlot={() => setAddPickerOpen(true)} onRandomMix={handleRandomMix}
        onToggleLockSameProvider={() => {
          if (!compare.lockSameProvider) {
            onUpdateCompare(syncCompareAligned(compare, rawSlots, slotLookupPool, { lockSameProvider: true, rejectDspFallback: false }));
          } else {
            onUpdateCompare({ ...compare, lockSameProvider: false });
          }
        }}
        onRejectDspFallback={() => onUpdateCompare(syncCompareAligned(compare, rawSlots, slotLookupPool, { rejectDspFallback: true }))}
        onAllowDspFallback={() => onUpdateCompare(syncCompareAligned(compare, rawSlots, slotLookupPool, { rejectDspFallback: false }))}
        onToggleBlindMode={() => { const next = !blindMode; setBlindMode(next); if (next) startNewBlindRound(); }}
        onPlaySequence={playSequence} onOpenVisualGuide={onOpenVisualGuide}
      />

      {blindMode ? (
        <CompareBlindTestPanel
          entries={blindEntries} blindPick={blindPick} excludedQuarantinedCount={blindExcludedCount}
          onStartNewRound={() => startNewBlindRound()}
          onPick={setBlindPick} onAudition={onAudition} onTypingBurst={onTypingBurst}
        />
      ) : (
        <>
          <div className={`grid grid-cols-1 md:grid-cols-2 ${resolvedSlots.length >= 3 ? 'xl:grid-cols-3' : ''} gap-4`}>
            {resolvedSlots.map((slot, idx) => (
              <CompareSlotCard
                key={slot.uid} slotLabel={slot.label} slotIndex={idx} accent={slot.color}
                totalSlots={resolvedSlots.length} canAddSlot={resolvedSlots.length < MAX_COMPARE_SLOTS}
                sw={slot.sw} slotASwitchId={slotA.sw.id}
                slotASwitch={slotA.sw} slotAEffectiveMods={slotA.effectiveMods}
                availableSwitches={switches} searchPool={slotLookupPool} globalMods={mods}
                effectiveMods={slot.effectiveMods} modsOverride={slot.modsOverride} modSummary={slot.modSummary}
                savedPresets={savedPresets} effectiveProvider={slot.effectiveProvider}
                targetProvider={slotA.effectiveProvider}
                targetProviderId={targetProviderId} targetProviderName={slotA.effectiveProvider?.providerName}
                lockSameProvider={compare.lockSameProvider} isSameSource={slot.isSameSourceAsA}
                isDspFallback={Boolean(compare.lockSameProvider && sourcePlan?.mode === 'dsp-fallback')}
                showCostPredictor={showCostPredictor}
                onChangeSwitch={(switchId) => updateSlot(slot.uid, { switchId })}
                onChangeProvider={(providerId) => handleChangeProvider(slot.uid, providerId)}
                onChangeModsOverride={(modsOverride) => updateSlot(slot.uid, { modsOverride })}
                onCloneSlot={() => cloneSlot(rawSlots[idx], slot.effectiveProvider?.providerId)}
                onRemoveSlot={() => onUpdateCompare(syncCompareAligned(compare, rawSlots.filter((r) => r.uid !== slot.uid), slotLookupPool))}
                onAudition={() => auditionSlot(slot.uid, slot.sw, slot.effectiveProvider?.providerId, slot.effectiveMods)}
                onTypingBurst={onTypingBurst ? () => onTypingBurst(slot.sw, slot.effectiveProvider?.providerId, slot.effectiveMods) : undefined}
                onSavePreset={onSavePreset}
                onDeletePreset={onDeletePreset}
                onOpenVisualGuide={onOpenVisualGuide}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowCharts((p) => !p)} className="px-3.5 py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:border-amber-accent flex items-center gap-1.5">
              {showCharts ? 'Hide Acoustic, Force & Radar Charts' : 'Show Acoustic, Force & Radar Charts'}
              {showCharts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            <button type="button" onClick={() => setShowSpecTable((p) => !p)} className="px-3.5 py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-surface text-ink-2 hover:border-amber-accent flex items-center gap-1.5">
              {showSpecTable ? 'Hide Spec Delta Table' : 'Show Spec Delta Table'}
              {showSpecTable ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showCharts && <CompareChartsGrid items={chartItems} onOpenVisualGuide={onOpenVisualGuide} />}
          {showCharts && (
            <CompareRadarChart items={resolvedSlots.map((s) => ({ uid: s.uid, label: s.label, color: s.color, sw: s.sw, mods: s.effectiveMods, modSummary: s.modSummary }))} />
          )}
          {showSpecTable && (
            <CompareMetricsTable items={resolvedSlots.map((s) => ({ uid: s.uid, label: s.label, color: s.color, sw: s.sw, provider: s.effectiveProvider, mods: s.effectiveMods, modSummary: s.modSummary }))} isAdvanced showCostPredictor={showCostPredictor} />
          )}
        </>
      )}

      <SwitchPickerModal
        open={addPickerOpen} title={`Add Switch to Compare Lab (${resolvedSlots.length}/${MAX_COMPARE_SLOTS})`}
        subtitle="Add another switch, or pick an already-loaded switch to compare different sources or mod setups."
        switches={switches} searchPool={slotLookupPool} selectedSwitchId={slotA.sw.id} mods={mods}
        targetProviderId={targetProviderId} lockSameProvider={compare.lockSameProvider}
        showCostPredictor={showCostPredictor}
        onSelect={addSlot} onClose={() => setAddPickerOpen(false)}
      />
        </>
      )}
    </div>
  );
}
