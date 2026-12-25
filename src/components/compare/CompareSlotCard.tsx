import { useId, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, Copy, X } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor, isDspEngineProvider, isProviderDifferentFromTarget } from '../../utils/compareSlots';
import { buildCompareSlotCopy } from '../../utils/compareSlotCopy';
import { predictBuildCost } from '../../utils/costPredictor';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { classifyProviderProvenance, isModRackActive } from '../../utils/provenance';
import { getQuarantineInfo } from '../../utils/switchQuarantine';
import { CostTierBadge } from '../CostTierBadge';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { QuarantineBadge } from '../QuarantineBadge';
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
  slotASwitch?: SwitchProfile;
  slotAEffectiveMods?: ModRackState;
  availableSwitches: SwitchProfile[];
  searchPool?: SwitchProfile[];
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
  slotLabel, slotIndex, accent, totalSlots, canAddSlot, sw, slotASwitchId, slotASwitch, slotAEffectiveMods,
  availableSwitches, searchPool, globalMods, effectiveMods, modsOverride, modSummary, savedPresets,
  effectiveProvider, targetProvider, targetProviderId, lockSameProvider, isSameSource, isDspFallback = false, showCostPredictor = false,
  onChangeSwitch, onChangeProvider, onChangeModsOverride, onCloneSlot, onRemoveSlot, onAudition, onTypingBurst,
  onSavePreset, onDeletePreset, onOpenVisualGuide,
}: CompareSlotCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const providerSelectId = useId();
  const isDark = useIsDarkTheme();
  const readableAccent = getReadableSlotColor(accent, isDark);
  const isSlotA = slotIndex === 0;
  const isSameSwitchVariant = !isSlotA && sw.id === slotASwitchId;
  const quick = useMemo(() => getSwitchQuickSummary(sw), [sw]);
  const intel = useMemo(() => deriveSwitchIntelligence(sw), [sw]);
  const bestScraper = useMemo(() => scoreSwitchCandidate(sw), [sw]);
  const providerProv = useMemo(() => classifyProviderProvenance(effectiveProvider), [effectiveProvider]);
  const quarantineInfo = useMemo(() => getQuarantineInfo(sw), [sw]);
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
      <div className="@container/slot bg-surface border border-line hover:border-line-strong rounded-xl p-3.5 sm:p-4 flex flex-col gap-3 studio-card min-w-0 transition-colors">
        {/* Band 1: Quiet slot rail */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: readableAccent }} aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold tracking-wide text-ink whitespace-nowrap">
              {isSlotA ? 'SLOT A · REF' : `SLOT ${slotLabel}`}
            </span>
            {isSameSwitchVariant && <span className="text-[11px] text-subtle whitespace-nowrap">· Same</span>}
            {showMixedBadge && (
              <span
                title={
                  isAudioMismatch
                    ? 'This slot uses a different mic/board source than Slot A, so tonal differences may reflect the recording rig.'
                    : 'This slot uses a different spec reference than Slot A; both play via SwitchLab Physical DSP.'
                }
                className="text-[11px] text-subtle flex items-center gap-1 whitespace-nowrap"
              >
                <AlertTriangle className="w-3 h-3 shrink-0 text-muted" />
                <span className="hidden min-[380px]:inline">{isAudioMismatch ? 'Diff src' : 'Diff ref'}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {!isSlotA && sw.id !== slotASwitchId && (
              <button
                type="button"
                onClick={() => onChangeSwitch(slotASwitchId)}
                title="Load Slot A's switch here to compare sources or mods"
                className="h-6 px-2 text-[10.5px] font-medium rounded-md border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong whitespace-nowrap transition-colors"
              >
                Same as A
              </button>
            )}
            {canAddSlot && onCloneSlot && (
              <button
                type="button"
                onClick={onCloneSlot}
                title="Clone this switch into a new slot to compare different sources or mods"
                aria-label={`Clone Slot ${slotLabel}`}
                className="h-6 w-6 flex items-center justify-center rounded-md text-muted hover:text-ink hover:bg-canvas shrink-0 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            )}
            {totalSlots > 2 && onRemoveSlot && (
              <button
                type="button"
                onClick={onRemoveSlot}
                title={`Remove Slot ${slotLabel}`}
                aria-label={`Remove Slot ${slotLabel}`}
                className="h-6 w-6 flex items-center justify-center rounded-md text-subtle hover:text-rose-400 hover:bg-canvas shrink-0 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Band 2: Open hero identity + switch picker */}
        <button
          type="button"
          aria-label={`Select Switch ${slotLabel}`}
          onClick={() => setPickerOpen(true)}
          className="group -mx-1.5 px-1.5 py-1 rounded-lg hover:bg-canvas/70 transition-colors flex items-start gap-3 text-left min-w-0"
        >
          <div className="w-[50px] h-[50px] flex items-center justify-center rounded-xl bg-canvas border border-line group-hover:border-line-strong transition-colors shrink-0">
            <SwitchGlyph sw={sw} size={38} detailed />
          </div>
          <div className="flex-1 min-w-0 pt-0.5 space-y-1">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <h3 className="text-[14.5px] font-bold text-ink leading-tight line-clamp-2 break-words min-w-0 flex items-center gap-1.5">
                {quarantineInfo && (
                  <QuarantineBadge
                    iconOnly
                    sourceLabel={bestScraper.label}
                    reason={quarantineInfo.reason}
                    detail={quarantineInfo.detail}
                    score={quarantineInfo.anomalyScore}
                  />
                )}
                <span className="min-w-0 line-clamp-2">{sw.name}</span>
              </h3>
              <span className="inline-flex items-center gap-1 shrink-0 mt-0.5" title="Overall tier grade">
                <span className="text-[10px] font-mono text-subtle leading-none">Tier</span>
                <TierGradeBadge grade={quick.ratings.tierGrade ?? 'A'} />
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11.5px] leading-tight min-w-0">
              <span className="text-muted truncate min-w-0">
                <span className="text-ink-2 font-medium">{sw.brand}</span>
                <span aria-hidden="true"> · </span>
                <span>{shortFeel}</span>
                <span aria-hidden="true"> · </span>
                <span className="capitalize">{sw.soundProfile}</span>
              </span>
              <span className="text-[11px] font-medium text-subtle group-hover:text-amber-accent transition-colors flex items-center gap-0.5 shrink-0">
                <span className="hidden min-[360px]:inline">Change</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </span>
            </div>
          </div>
        </button>

        {/* Band 3: Airy 3-column instrument readout */}
        <div className="space-y-2 min-w-0">
          <div className="grid grid-cols-3 gap-3 py-2 border-y border-line-soft min-w-0">
            <div className="min-w-0">
              <div className="text-[10px] text-subtle leading-none">Weight</div>
              <div className="font-mono tabular-nums text-xs font-semibold text-ink leading-tight mt-1 whitespace-nowrap">
                {sw.actuationForce}/{bottomOutLabel}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-subtle leading-none">Travel</div>
              <div className="font-mono tabular-nums text-xs font-semibold text-ink leading-tight mt-1 whitespace-nowrap">
                {sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}
                <span className="text-[10px] font-normal text-subtle ml-0.5">mm</span>
              </div>
            </div>
            <div className="min-w-0" title="Estimated loudness (modeled, not SPL-meter measured)">
              <div className="text-[10px] text-subtle leading-none">Est. vol</div>
              <div className="font-mono tabular-nums text-xs font-semibold text-ink leading-tight mt-1 whitespace-nowrap">
                ~{intel.estDba}
                <span className="text-[10px] font-normal text-subtle ml-0.5">dBA</span>
              </div>
            </div>
          </div>

          {costPrediction && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              <CostTierBadge cost={costPrediction.totalTier} prefix="Est. Build:" />
              <CostTierBadge cost={costPrediction.switchTier} prefix="Sw:" showLabel={false} />
              <CostTierBadge cost={costPrediction.modsTier} prefix="Cfg:" showLabel={false} />
            </div>
          )}
        </div>

        {/* Band 4: Calm tonal controls shelf + anchored action rail */}
        <div className="flex-1 flex flex-col gap-2.5 rounded-lg bg-canvas/55 p-2.5 min-w-0">
          <div className="grid grid-cols-[54px_minmax(0,1fr)] sm:grid-cols-[100px_minmax(0,1fr)] items-start gap-x-2.5 min-w-0">
            <label htmlFor={providerSelectId} className="h-9 sm:h-8 flex items-center text-[11px] font-medium text-muted whitespace-nowrap">
              <span className="sm:hidden">Source</span>
              <span className="hidden sm:inline">Recording Source</span>
            </label>
            <div className="min-w-0 space-y-1">
              <select
                id={providerSelectId}
                aria-label={`Provider for Switch ${slotLabel}`}
                value={effectiveProvider?.providerId || ''}
                onChange={(e) => onChangeProvider(e.target.value)}
                className="w-full max-w-full min-w-0 h-9 sm:h-8 px-2.5 text-base sm:text-xs bg-surface border border-line rounded-lg text-ink-2 hover:border-line-strong transition-colors truncate"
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
              <p
                className="text-[10.5px] leading-snug text-subtle line-clamp-2 break-words"
                title={
                  showMixedBadge
                    ? `Different source from Slot A — tonal differences may reflect the archive or recording rig. ${providerProv.detail}`
                    : isDspFallback
                      ? `Shared curated DSP fallback. ${providerProv.detail}`
                      : `${effectiveProvider?.boardContext ? `${effectiveProvider.boardContext} — ` : ''}${providerProv.detail}`
                }
              >
                <span className="font-mono font-medium text-muted">
                  {showMixedBadge ? `Mixed · ${slotBadgeLabel}` : slotBadgeLabel}
                </span>
                {effectiveProvider?.boardContext && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{effectiveProvider.boardContext}</span>
                  </>
                )}
              </p>
            </div>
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
            showAuditionRow
          />
        </div>
      </div>

      <SwitchPickerModal
        open={pickerOpen}
        title={`Select Slot ${slotLabel} Switch`}
        subtitle={pickerSubtitle}
        switches={availableSwitches}
        searchPool={searchPool}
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
        accent={accent}
        sw={sw}
        effectiveMods={effectiveMods}
        refSwitch={!isSlotA ? (slotASwitch || availableSwitches.find((s) => s.id === slotASwitchId)) : undefined}
        refMods={!isSlotA ? slotAEffectiveMods : undefined}
        availableSwitches={availableSwitches}
        quick={quick}
        intel={intel}
        slotCopy={slotCopy}
        bestScraperLabel={bestScraper.label}
        onAudition={onAudition}
        onTypingBurst={onTypingBurst}
      />
    </>
  );
}
