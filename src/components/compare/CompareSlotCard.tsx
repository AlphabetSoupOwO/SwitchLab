import { useMemo, useState } from 'react';
import { AlertTriangle, AudioLines, ChevronDown, Copy, Play, SlidersHorizontal, X } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor, isDspEngineProvider, isProviderDifferentFromTarget } from '../../utils/compareSlots';
import { buildCompareSlotCopy } from '../../utils/compareSlotCopy';
import { predictBuildCost } from '../../utils/costPredictor';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { classifyProviderProvenance, isModRackActive } from '../../utils/provenance';
import { CostTierBadge } from '../CostTierBadge';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { SwitchGlyph } from '../SwitchGlyph';
import { SwitchPickerModal } from '../picker/SwitchPickerModal';
import { TierGradeBadge } from '../repo/TierGradeBadge';
import { CompareSlotDetailModal } from './CompareSlotDetailModal';
import { CompareSlotModEditor } from './CompareSlotModEditor';

interface CompareSlotCardProps {
  slotLabel: string;
  slotIndex: number;
  accent: string;
  totalSlots: number;
  canAddSlot: boolean;
  sw: SwitchProfile;
  slotASwitchId: string;
  availableSwitches: SwitchProfile[];
  globalMods: ModRackState;
  effectiveMods: ModRackState;
  modsOverride: ModRackState | null;
  modSummary: string;
  savedPresets: SavedModPreset[];
  effectiveProvider?: ProviderSample;
  targetProvider?: ProviderSample;
  targetProviderId: string;
  targetProviderName?: string;
  lockSameProvider: boolean;
  isSameSource: boolean;
  isDspFallback?: boolean;
  showCostPredictor?: boolean;
  onChangeSwitch: (switchId: string) => void;
  onChangeProvider: (providerId: string) => void;
  onChangeModsOverride: (next: ModRackState | null) => void;
  onCloneSlot?: () => void;
  onRemoveSlot?: () => void;
  onAudition: () => void;
  onTypingBurst?: () => void;
  onSavePreset?: (name: string, modsOverride?: ModRackState) => void;
  onDeletePreset?: (id: string) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function CompareSlotCard({
  slotLabel, slotIndex, accent, totalSlots, canAddSlot, sw, slotASwitchId,
  availableSwitches, globalMods, effectiveMods, modsOverride, modSummary, savedPresets,
  effectiveProvider, targetProvider, targetProviderId, lockSameProvider, isSameSource, isDspFallback = false, showCostPredictor = false,
  onChangeSwitch, onChangeProvider, onChangeModsOverride, onCloneSlot, onRemoveSlot, onAudition, onTypingBurst,
  onSavePreset, onDeletePreset, onOpenVisualGuide,
}: CompareSlotCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const isDark = useIsDarkTheme();
  const readableAccent = getReadableSlotColor(accent, isDark);
  const isSlotA = slotIndex === 0;
  const isSameSwitchVariant = !isSlotA && sw.id === slotASwitchId;
  const quick = useMemo(() => getSwitchQuickSummary(sw), [sw]);
  const intel = useMemo(() => deriveSwitchIntelligence(sw), [sw]);
  const bestScraper = useMemo(() => scoreSwitchCandidate(sw), [sw]);
  const providerProv = useMemo(() => classifyProviderProvenance(effectiveProvider), [effectiveProvider]);
  const isDspSlot = isDspEngineProvider(effectiveProvider);
  const modsActive = isModRackActive(effectiveMods);
  const slotCopy = useMemo(
    () => buildCompareSlotCopy(sw, quick, intel, { catalogLabel: bestScraper.label, modsActive }),
    [sw, quick, intel, bestScraper.label, modsActive]
  );
  const effectiveTarget: ProviderSample | undefined =
    targetProvider ||
    (targetProviderId
      ? { providerId: targetProviderId, providerName: '', micSetup: '', boardContext: '', sourceUrl: '', scrapedAt: '' }
      : undefined);
  const isAudioMismatch = Boolean(effectiveProvider?.audioUrl || effectiveTarget?.audioUrl);
  const archiveProviders = useMemo(() => sw.providers.filter((p) => !isDspEngineProvider(p)), [sw.providers]);
  const dspProviders = useMemo(() => sw.providers.filter((p) => isDspEngineProvider(p)), [sw.providers]);
  const showMixedBadge = !isDspFallback && !isSlotA && !isSameSource && !isDspSlot;
  const isSpecNoWav = !isDspSlot && !effectiveProvider?.audioUrl;
  const slotBadgeLabel = isDspSlot
    ? 'DSP'
    : effectiveProvider?.providerId === 'keybumps-studio' && isSpecNoWav
      ? 'Ref'
      : isSpecNoWav
        ? 'DSP'
        : providerProv.kind === 'measured'
          ? 'WAV'
          : 'Ref';
  const shortFeel =
    sw.type === 'linear' ? 'Linear'
      : sw.type === 'tactile' ? 'Tactile'
        : sw.type === 'clicky' ? (/box|bar|clickiez/i.test(sw.name) ? 'Click-Bar' : 'Click-Jacket')
          : 'Silent';
  const bottomOutLabel = !effectiveMods.bypassed && effectiveMods.springSwapWeight
    ? `${effectiveMods.springSwapWeight}g*`
    : `${sw.bottomOutForce}g`;
  const costPrediction = useMemo(() => (showCostPredictor ? predictBuildCost(sw, effectiveMods) : null), [showCostPredictor, sw, effectiveMods]);

  const pickerSubtitle = lockSameProvider
    ? 'Same Source is ON — picking any switch auto-aligns all slots to the best common scraped source, or SwitchLab DSP if none.'
    : 'Classified by switch mechanism and sound signature — click Hear to preview before selecting.';

  return (
    <>
      <div className="bg-surface border border-line hover:border-line-strong rounded-xl p-3.5 sm:p-4 flex flex-col gap-3 studio-card min-w-0 transition-colors">
        {/* Header: slot identity + actions + switch selector */}
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: readableAccent }} aria-hidden="true" />
              <span className="font-mono text-[11px] font-semibold tracking-wide text-ink whitespace-nowrap">
                {isSlotA ? 'SLOT A · REF' : `SLOT ${slotLabel}`}
              </span>
              {isSameSwitchVariant && <span className="text-[11px] text-subtle whitespace-nowrap">Same</span>}
              {showMixedBadge && (
                <span
                  title={
                    isAudioMismatch
                      ? 'This slot uses a different mic/board source than Slot A, so tonal differences may reflect the recording rig.'
                      : 'This slot uses a different spec reference than Slot A; both play via SwitchLab Physical DSP.'
                  }
                  className="text-[11px] text-muted flex items-center gap-1 whitespace-nowrap"
                >
                  <AlertTriangle className="w-3 h-3 shrink-0 text-amber-tint" /> {isAudioMismatch ? 'Diff Src' : 'Diff Ref'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 min-w-0">
              {canAddSlot && onCloneSlot && (
                <button
                  type="button" onClick={onCloneSlot} title="Clone this switch into a new slot to compare different sources or mods"
                  aria-label={`Clone Slot ${slotLabel}`}
                  className="h-7 px-2 text-[11px] font-medium rounded-md border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong flex items-center gap-1 whitespace-nowrap"
                >
                  <Copy className="w-3 h-3 shrink-0" />
                  <span className="hidden sm:inline">Clone</span>
                </button>
              )}
              {onTypingBurst && (
                <button
                  type="button" onClick={onTypingBurst}
                  className="h-7 px-2 text-[11px] font-medium rounded-md border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong flex items-center gap-1 whitespace-nowrap"
                >
                  <AudioLines className="w-3 h-3 shrink-0" /> Burst
                </button>
              )}
              <button
                type="button" onClick={onAudition}
                className="h-7 px-2.5 text-[11px] font-semibold rounded-md border border-amber-mid bg-amber-soft text-amber-tint hover:bg-cta hover:text-cta-ink flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                <Play className="w-2.5 h-2.5 shrink-0" fill="currentColor" /> Play {slotLabel}
              </button>
              {totalSlots > 2 && onRemoveSlot && (
                <button
                  type="button" onClick={onRemoveSlot} aria-label={`Remove Slot ${slotLabel}`}
                  className="h-7 w-7 flex items-center justify-center rounded-md border border-line bg-canvas text-subtle hover:text-rose-400 hover:border-line-strong shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-[46px] h-[46px] flex items-center justify-center rounded-lg bg-canvas border border-line shrink-0">
              <SwitchGlyph sw={sw} size={36} detailed />
            </div>
            <button
              type="button" aria-label={`Select Switch ${slotLabel}`} onClick={() => setPickerOpen(true)}
              className="flex-1 min-w-0 h-[46px] px-2.5 bg-canvas border border-line rounded-lg text-ink flex items-center justify-between gap-2 hover:border-line-strong transition-colors text-left"
            >
              <span className="text-[13px] font-semibold line-clamp-2 leading-tight break-words min-w-0">{sw.name}</span>
              <span className="text-[10px] font-medium text-muted flex items-center gap-0.5 shrink-0">
                <SlidersHorizontal className="w-3 h-3 shrink-0" />
                <span className="hidden min-[400px]:inline">Browse</span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </span>
            </button>
            <div className="w-[66px] sm:w-[70px] h-[46px] shrink-0">
              {isSlotA ? (
                <span
                  aria-hidden="true"
                  className="w-full h-full px-1.5 rounded-lg border border-line-soft bg-canvas/50 text-[10px] font-mono text-subtle flex items-center justify-center select-none"
                >
                  Ref
                </span>
              ) : sw.id !== slotASwitchId ? (
                <button
                  type="button" onClick={() => onChangeSwitch(slotASwitchId)}
                  title="Load Slot A's switch here to compare sources or mods"
                  className="w-full h-full px-1.5 text-[10px] font-medium leading-tight rounded-lg border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong flex items-center justify-center text-center transition-colors"
                >
                  Same as A
                </button>
              ) : (
                <span
                  title="Same switch loaded as Slot A"
                  className="w-full h-full px-1.5 rounded-lg border border-line-soft bg-canvas/50 text-[10px] font-mono text-subtle flex items-center justify-center select-none"
                >
                  Match
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Balanced 2-row spec strip (no orphan dBA line) */}
        <div className="space-y-1 min-w-0 text-[11px] leading-snug">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-muted">
            <span className="text-ink-2 font-medium">{sw.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{sw.soundProfile}</span>
            <span aria-hidden="true">·</span>
            <span>{shortFeel}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono tabular-nums text-subtle">
            <span className="whitespace-nowrap">{sw.actuationForce}g/{bottomOutLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}mm</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
              <span>Tier</span>
              <TierGradeBadge grade={quick.ratings.tierGrade ?? 'A'} />
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap" title="Estimated loudness (modeled, not SPL-meter measured)">
              ~{intel.estDba} dBA
            </span>
          </div>
        </div>

        {costPrediction && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
            <CostTierBadge cost={costPrediction.totalTier} prefix="Est. Build:" />
            <CostTierBadge cost={costPrediction.switchTier} prefix="Sw:" showLabel={false} />
            <CostTierBadge cost={costPrediction.modsTier} prefix="Cfg:" showLabel={false} />
          </div>
        )}

        {/* Controls: Recording Source (full fixture visible) + Mod Setup (Tune & Details) */}
        <div className="space-y-2.5 pt-2.5 border-t border-line-soft min-w-0 mt-auto">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-2 min-w-0 text-[11px]">
              <label className="text-muted shrink-0">Recording Source</label>
              <span
                title={
                  showMixedBadge
                    ? `Different source from Slot A — tonal differences may reflect the archive or recording rig. ${providerProv.detail}`
                    : isDspFallback
                      ? `Shared curated DSP fallback. ${providerProv.detail}`
                      : providerProv.detail
                }
                className="font-mono text-[10px] leading-tight text-subtle whitespace-nowrap shrink-0"
              >
                {showMixedBadge ? `Mixed · ${slotBadgeLabel}` : slotBadgeLabel}
              </span>
            </div>
            <select
              aria-label={`Provider for Switch ${slotLabel}`} value={effectiveProvider?.providerId || ''}
              onChange={(e) => onChangeProvider(e.target.value)}
              className="w-full max-w-full min-w-0 h-9 sm:h-8 px-2.5 text-base sm:text-xs bg-canvas border border-line rounded-lg text-ink-2"
            >
              {dspProviders.length > 0 && archiveProviders.length > 0 ? (
                <>
                  <optgroup label="Archives & Recordings">
                    {archiveProviders.map((p) => (
                      <option key={p.providerId} value={p.providerId}>
                        {p.providerName} — {p.boardContext}
                        {!isSlotA && isProviderDifferentFromTarget(p, effectiveTarget) ? ' (Different source)' : ''}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Synthesis Engine (Fallback)">
                    {dspProviders.map((p) => (
                      <option key={p.providerId} value={p.providerId}>
                        {p.providerName} — {p.boardContext} (Engine fallback)
                      </option>
                    ))}
                  </optgroup>
                </>
              ) : (
                sw.providers.map((p) => (
                  <option key={p.providerId} value={p.providerId}>
                    {p.providerName} — {p.boardContext}
                    {!isSlotA && isProviderDifferentFromTarget(p, effectiveTarget) ? ' (Different source)' : ''}
                  </option>
                ))
              )}
            </select>
            {effectiveProvider?.boardContext && (
              <p
                className="text-[11px] text-subtle leading-snug break-words"
                title={providerProv.detail}
              >
                {effectiveProvider.boardContext}
              </p>
            )}
          </div>

          <CompareSlotModEditor
            slotLabel={slotLabel}
            accent={accent}
            sw={sw}
            effectiveProvider={effectiveProvider}
            globalMods={globalMods}
            modsOverride={modsOverride}
            modSummary={modSummary}
            savedPresets={savedPresets}
            showCostPredictor={showCostPredictor}
            onChangeModsOverride={onChangeModsOverride}
            onAudition={onAudition}
            onTypingBurst={onTypingBurst}
            onSavePreset={onSavePreset}
            onDeletePreset={onDeletePreset}
            onOpenVisualGuide={onOpenVisualGuide}
            onOpenDetails={() => setDetailOpen(true)}
            detailsTooltip={slotCopy.tooltipText}
          />
        </div>
      </div>

      <SwitchPickerModal
        open={pickerOpen}
        title={`Select Slot ${slotLabel} Switch`}
        subtitle={pickerSubtitle}
        switches={availableSwitches}
        selectedSwitchId={sw.id}
        mods={effectiveMods}
        targetProviderId={!isSlotA ? targetProviderId : undefined}
        lockSameProvider={!isSlotA ? lockSameProvider : false}
        showCostPredictor={showCostPredictor}
        onSelect={onChangeSwitch}
        onClose={() => setPickerOpen(false)}
      />

      <CompareSlotDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        slotLabel={slotLabel}
        sw={sw}
        effectiveMods={effectiveMods}
        quick={quick}
        intel={intel}
        slotCopy={slotCopy}
        bestScraperLabel={bestScraper.label}
        onAudition={onAudition}
      />
    </>
  );
}
