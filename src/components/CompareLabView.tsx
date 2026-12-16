import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCompareFft } from '../hooks/useCompareFft';
import type { CompareSlotConfig, CompareState, ComplexityLevel, ModRackState, SavedModPreset, SwitchProfile } from '../types/switch';
import {
  MAX_COMPARE_SLOTS, SLOT_COLORS, createSlotUid, normalizeCompareSlots,
  resolveCompareSlots, syncCompareWithSlots,
} from '../utils/compareSlots';
import { estimateSpectrumCurve } from '../utils/spectrumEstimate';
import { pickRandomSwitches } from '../utils/surpriseRecipes';
import { CompareBlindTestPanel } from './compare/CompareBlindTestPanel';
import { CompareChartsGrid } from './compare/CompareChartsGrid';
import { CompareControlBar } from './compare/CompareControlBar';
import { CompareMetricsTable } from './compare/CompareMetricsTable';
import { CompareRadarChart } from './compare/CompareRadarChart';
import { CompareSlotCard } from './compare/CompareSlotCard';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { SwitchPickerModal } from './picker/SwitchPickerModal';

interface CompareLabViewProps {
  switches: SwitchProfile[];
  compare: CompareState;
  mods: ModRackState;
  savedPresets: SavedModPreset[];
  complexity: ComplexityLevel;
  showCostPredictor?: boolean;
  onUpdateCompare: (next: CompareState) => void;
  onAudition: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function CompareLabView({
  switches, compare, mods, savedPresets, complexity, showCostPredictor = false, onUpdateCompare, onAudition, onTypingBurst, onOpenVisualGuide,
}: CompareLabViewProps) {
  const [showCharts, setShowCharts] = useState(complexity !== 'simple');
  const [showSpecTable, setShowSpecTable] = useState(complexity === 'pro' || complexity === 'advanced');
  const [blindMode, setBlindMode] = useState(false);
  const [blindOrder, setBlindOrder] = useState<number[]>([0, 1]);
  const [blindPick, setBlindPick] = useState<string | null>(null);
  const [addPickerOpen, setAddPickerOpen] = useState(false);
  const [isSequencing, setIsSequencing] = useState(false);
  const seqTimersRef = useRef<number[]>([]);
  const { liveFfts, auditionSlot } = useCompareFft(onAudition);

  useEffect(() => { setShowCharts(complexity !== 'simple'); setShowSpecTable(complexity === 'pro' || complexity === 'advanced'); }, [complexity]);

  const stopSequence = () => {
    seqTimersRef.current.forEach((id) => window.clearTimeout(id));
    seqTimersRef.current = [];
    setIsSequencing(false);
  };
  useEffect(() => () => stopSequence(), []);

  const canCustomizeSlot = complexity === 'pro' || complexity === 'advanced';
  const rawSlots = useMemo(() => normalizeCompareSlots(compare, switches), [compare, switches]);
  const resolvedSlots = useMemo(
    () => resolveCompareSlots(rawSlots, switches, mods, compare.lockSameProvider, canCustomizeSlot),
    [rawSlots, switches, mods, compare.lockSameProvider, canCustomizeSlot]
  );

  const slotA = resolvedSlots[0];
  const targetProviderId = slotA?.effectiveProvider?.providerId || '';
  const matchingSwitches = useMemo(() => {
    if (!targetProviderId) return switches;
    const filtered = switches.filter((s) => s.providers.some((p) => p.providerId === targetProviderId));
    return filtered.length > 0 ? filtered : switches;
  }, [switches, targetProviderId]);
  const availableOthers = compare.lockSameProvider ? matchingSwitches : switches;

  const isAllSameSource = resolvedSlots.every((s) => s.isSameSourceAsA);
  const hasSameSwitchVariants = new Set(resolvedSlots.map((s) => s.sw.id)).size < resolvedSlots.length;

  const startNewBlindRound = (count = resolvedSlots.length) => {
    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    setBlindOrder(order);
    setBlindPick(null);
  };

  useEffect(() => {
    if (blindOrder.length !== resolvedSlots.length) startNewBlindRound(resolvedSlots.length);
  }, [resolvedSlots.length, blindOrder.length]);

  const blindEntries = useMemo(() => {
    const validOrder = blindOrder.length === resolvedSlots.length ? blindOrder : resolvedSlots.map((_, i) => i);
    return validOrder.map((slotIdx, pos) => {
      const item = resolvedSlots[slotIdx] || resolvedSlots[0];
      return {
        uid: item.uid, mysteryLabel: `#${pos + 1}`, keyHint: String(pos + 1),
        color: SLOT_COLORS[pos % SLOT_COLORS.length], sw: item.sw, prov: item.effectiveProvider,
        mods: item.effectiveMods, modSummary: item.modSummary,
      };
    });
  }, [blindOrder, resolvedSlots]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.repeat) return;
      const idx = Number(e.key) - 1;
      if (!Number.isInteger(idx) || idx < 0 || idx >= resolvedSlots.length) return;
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
  }, [resolvedSlots, blindEntries, blindMode, auditionSlot]);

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
    const next = rawSlots.map((s) => (s.uid === uid ? { ...s, ...patch } : s));
    onUpdateCompare(syncCompareWithSlots(compare, next, extraCompare));
  };

  const addSlot = (switchId: string) => {
    if (rawSlots.length >= MAX_COMPARE_SLOTS) return;
    const next = [...rawSlots, { uid: createSlotUid(), switchId, providerId: compare.lockSameProvider ? targetProviderId : '', modsOverride: null }];
    onUpdateCompare(syncCompareWithSlots(compare, next));
  };

  const cloneSlot = (source: CompareSlotConfig, effectiveProviderId?: string) => {
    if (rawSlots.length >= MAX_COMPARE_SLOTS) return;
    const clone: CompareSlotConfig = {
      uid: createSlotUid(),
      switchId: source.switchId,
      providerId: source.providerId || effectiveProviderId || '',
      modsOverride: source.modsOverride ? { ...source.modsOverride } : null,
    };
    onUpdateCompare(syncCompareWithSlots(compare, [...rawSlots, clone]));
  };

  const chartItems = useMemo(
    () => resolvedSlots.map((s) => ({
      uid: s.uid, label: s.label, color: s.color, sw: s.sw,
      spectrum: estimateSpectrumCurve(s.sw, s.effectiveMods), liveFft: liveFfts[s.uid],
      springSwapWeight: !s.effectiveMods.bypassed ? s.effectiveMods.springSwapWeight : null,
    })),
    [resolvedSlots, liveFfts]
  );

  const handleRandomMix = (count: number) => {
    stopSequence();
    let picked: SwitchProfile[];
    let forcedProviderId = '';

    if (compare.lockSameProvider) {
      const preferredPool = targetProviderId
        ? switches.filter((s) => s.providers.some((p) => p.providerId === targetProviderId))
        : [];
      if (preferredPool.length >= 2) {
        forcedProviderId = targetProviderId;
        picked = pickRandomSwitches(preferredPool, Math.min(count, preferredPool.length));
      } else {
        const providerBuckets = new Map<string, SwitchProfile[]>();
        for (const sw of switches) {
          for (const p of sw.providers) {
            const bucket = providerBuckets.get(p.providerId);
            if (bucket) bucket.push(sw);
            else providerBuckets.set(p.providerId, [sw]);
          }
        }
        const candidates = Array.from(providerBuckets.entries())
          .filter(([, list]) => list.length >= Math.min(count, 2))
          .sort((a, b) => {
            const aEnough = a[1].length >= count ? 1 : 0;
            const bEnough = b[1].length >= count ? 1 : 0;
            if (aEnough !== bEnough) return bEnough - aEnough;
            const aNonDsp = a[0] !== 'switchlab-dsp' ? 1 : 0;
            const bNonDsp = b[0] !== 'switchlab-dsp' ? 1 : 0;
            if (aNonDsp !== bNonDsp) return bNonDsp - aNonDsp;
            return b[1].length - a[1].length;
          });
        const fallback = candidates[0];
        if (fallback) {
          forcedProviderId = fallback[0];
          picked = pickRandomSwitches(fallback[1], Math.min(count, fallback[1].length));
        } else {
          picked = pickRandomSwitches(switches, count);
        }
      }
    } else {
      picked = pickRandomSwitches(switches, count);
    }

    const nextSlots: CompareSlotConfig[] = picked.map((sw) => ({
      uid: createSlotUid(),
      switchId: sw.id,
      providerId: forcedProviderId,
      modsOverride: null,
    }));
    onUpdateCompare(syncCompareWithSlots(compare, nextSlots));
    if (blindMode) startNewBlindRound(nextSlots.length);
    if (picked[0]) {
      auditionSlot(nextSlots[0].uid, picked[0], forcedProviderId || picked[0].providers[0]?.providerId, mods);
    }
  };

  return (
    <div className="space-y-6">
      <CompareControlBar
        slotCount={resolvedSlots.length} maxSlots={MAX_COMPARE_SLOTS} lockSameProvider={compare.lockSameProvider}
        blindMode={blindMode} isAllSameSource={isAllSameSource} hasSameSwitchVariants={hasSameSwitchVariants}
        isSequencing={isSequencing} matchingCount={matchingSwitches.length} providerA={slotA.effectiveProvider}
        onAddSlot={() => setAddPickerOpen(true)} onRandomMix={handleRandomMix}
        onToggleLockSameProvider={() => onUpdateCompare({ ...compare, lockSameProvider: !compare.lockSameProvider })}
        onToggleBlindMode={() => { const next = !blindMode; setBlindMode(next); if (next) startNewBlindRound(); }}
        onPlaySequence={playSequence} onOpenVisualGuide={onOpenVisualGuide}
      />

      {blindMode ? (
        <CompareBlindTestPanel
          entries={blindEntries} blindPick={blindPick} onStartNewRound={() => startNewBlindRound()}
          onPick={setBlindPick} onAudition={onAudition} onTypingBurst={onTypingBurst}
        />
      ) : (
        <>
          <div className={`grid grid-cols-1 @2xl/workspace:grid-cols-2 ${resolvedSlots.length >= 3 ? '@5xl/workspace:grid-cols-3' : ''} gap-4`}>
            {resolvedSlots.map((slot, idx) => (
              <CompareSlotCard
                key={slot.uid} slotLabel={slot.label} slotIndex={idx} accent={slot.color}
                totalSlots={resolvedSlots.length} canAddSlot={resolvedSlots.length < MAX_COMPARE_SLOTS}
                canCustomizeSlot={canCustomizeSlot} isAdvanced={complexity === 'advanced'} sw={slot.sw} slotASwitchId={slotA.sw.id}
                availableSwitches={idx === 0 ? switches : availableOthers} globalMods={mods}
                effectiveMods={slot.effectiveMods} modsOverride={slot.modsOverride} modSummary={slot.modSummary}
                savedPresets={savedPresets} effectiveProvider={slot.effectiveProvider}
                targetProviderId={targetProviderId} targetProviderName={slotA.effectiveProvider?.providerName}
                lockSameProvider={compare.lockSameProvider} isSameSource={slot.isSameSourceAsA} isSimple={complexity === 'simple'}
                showCostPredictor={showCostPredictor}
                onChangeSwitch={(switchId) => updateSlot(slot.uid, { switchId })}
                onChangeProvider={(providerId) => updateSlot(
                  slot.uid, { providerId },
                  idx > 0 && compare.lockSameProvider && providerId !== targetProviderId ? { lockSameProvider: false } : undefined
                )}
                onChangeModsOverride={(modsOverride) => updateSlot(slot.uid, { modsOverride })}
                onCloneSlot={() => cloneSlot(rawSlots[idx], slot.effectiveProvider?.providerId)}
                onRemoveSlot={() => onUpdateCompare(syncCompareWithSlots(compare, rawSlots.filter((r) => r.uid !== slot.uid)))}
                onAudition={() => auditionSlot(slot.uid, slot.sw, slot.effectiveProvider?.providerId, slot.effectiveMods)}
                onTypingBurst={onTypingBurst ? () => onTypingBurst(slot.sw, slot.effectiveProvider?.providerId, slot.effectiveMods) : undefined}
              />
            ))}
          </div>

          {complexity !== 'simple' && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setShowCharts((p) => !p)} className="px-3 py-1.5 text-xs font-medium rounded border border-line-strong bg-surface text-ink-3 hover:border-[#F59E0B] flex items-center gap-1.5">
                {showCharts ? 'Hide Acoustic & Force Charts' : 'Show Acoustic & Force Charts'}
                {showCharts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {canCustomizeSlot && (
                <button type="button" onClick={() => setShowSpecTable((p) => !p)} className="px-3 py-1.5 text-xs font-medium rounded border border-line-strong bg-surface text-ink-3 hover:border-[#06B6D4] flex items-center gap-1.5">
                  {showSpecTable ? 'Hide Spec Delta Table' : 'Show Spec Delta Table'}
                  {showSpecTable ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          )}

          {complexity !== 'simple' && showCharts && <CompareChartsGrid items={chartItems} onOpenVisualGuide={onOpenVisualGuide} />}
          {canCustomizeSlot && showCharts && (
            <CompareRadarChart items={resolvedSlots.map((s) => ({ uid: s.uid, label: s.label, color: s.color, sw: s.sw, mods: s.effectiveMods, modSummary: s.modSummary }))} />
          )}
          {canCustomizeSlot && showSpecTable && (
            <CompareMetricsTable items={resolvedSlots.map((s) => ({ uid: s.uid, label: s.label, color: s.color, sw: s.sw, provider: s.effectiveProvider, mods: s.effectiveMods, modSummary: s.modSummary }))} isAdvanced={complexity === 'advanced'} showCostPredictor={showCostPredictor} />
          )}
        </>
      )}

      <SwitchPickerModal
        open={addPickerOpen} title={`Add Switch to Compare Lab (${resolvedSlots.length}/${MAX_COMPARE_SLOTS})`}
        subtitle="Add another switch, or pick an already-loaded switch to compare different sources or mod setups."
        switches={availableOthers} selectedSwitchId={slotA.sw.id} mods={mods}
        targetProviderId={targetProviderId} lockSameProvider={compare.lockSameProvider}
        showCostPredictor={showCostPredictor}
        onSelect={addSlot} onClose={() => setAddPickerOpen(false)}
      />
    </div>
  );
}
