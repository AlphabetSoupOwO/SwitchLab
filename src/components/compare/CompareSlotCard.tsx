import { useMemo, useState } from 'react';
import { AlertTriangle, AudioLines, ChevronDown, Copy, Play, SlidersHorizontal, X } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor } from '../../utils/compareSlots';
import { predictBuildCost } from '../../utils/costPredictor';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { classifyProviderProvenance, isModRackActive } from '../../utils/provenance';
import { CostTierBadge } from '../CostTierBadge';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { SwitchPickerModal } from '../picker/SwitchPickerModal';
import { TierGradeBadge } from '../repo/TierGradeBadge';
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
  targetProviderId: string;
  targetProviderName?: string;
  lockSameProvider: boolean;
  isSameSource: boolean;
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
  effectiveProvider, targetProviderId, lockSameProvider, isSameSource, showCostPredictor = false,
  onChangeSwitch, onChangeProvider, onChangeModsOverride, onCloneSlot, onRemoveSlot, onAudition, onTypingBurst,
  onSavePreset, onDeletePreset, onOpenVisualGuide,
}: CompareSlotCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const isDark = useIsDarkTheme();
  const readableAccent = getReadableSlotColor(accent, isDark);
  const isSlotA = slotIndex === 0;
  const isSameSwitchVariant = !isSlotA && sw.id === slotASwitchId;
  const quick = useMemo(() => getSwitchQuickSummary(sw), [sw]);
  const intel = useMemo(() => deriveSwitchIntelligence(sw), [sw]);
  const bestScraper = useMemo(() => scoreSwitchCandidate(sw), [sw]);
  const providerProv = useMemo(() => classifyProviderProvenance(effectiveProvider), [effectiveProvider]);
  const isDspFallbackSlot = effectiveProvider?.providerId === 'switchlab-dsp';
  const modsActive = isModRackActive(effectiveMods);
  const costPrediction = useMemo(() => (showCostPredictor ? predictBuildCost(sw, effectiveMods) : null), [showCostPredictor, sw, effectiveMods]);

  const pickerSubtitle = lockSameProvider
    ? 'Same Source is ON — picking any switch auto-aligns all slots to the best common scraped source, or SwitchLab DSP if none.'
    : 'Classified by switch mechanism and sound signature — click Hear to preview before selecting.';

  return (
    <>
      <div className="bg-surface border border-line rounded-xl p-3 sm:p-4 space-y-3 studio-card min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: readableAccent }} aria-hidden="true" />
            <span className="font-mono text-xs font-semibold text-ink whitespace-nowrap">
              {isSlotA ? 'SLOT A · REF' : `SLOT ${slotLabel}`}
            </span>
            {isSameSwitchVariant && <span className="text-[11px] font-medium text-muted whitespace-nowrap">Same Switch</span>}
            {!isSlotA && !isSameSource && (
              <span
                title="This slot uses a different mic/board source than Slot A, so tonal differences may reflect the recording rig."
                className="text-[11px] font-medium text-amber-accent flex items-center gap-1 whitespace-nowrap"
              >
                <AlertTriangle className="w-3 h-3" /> Diff Source
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 min-w-0 max-w-full">
            {canAddSlot && onCloneSlot && (
              <button
                type="button" onClick={onCloneSlot} title="Clone this switch into a new slot to compare different sources or mods"
                className="px-2 py-1.5 min-h-[36px] sm:min-h-0 text-[11px] font-medium rounded-lg border border-line bg-canvas text-ink-3 hover:text-ink flex items-center gap-1 whitespace-nowrap"
              >
                <Copy className="w-3 h-3" /> Clone
              </button>
            )}
            {onTypingBurst && (
              <button
                type="button" onClick={onTypingBurst}
                className="px-2 sm:px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas flex items-center gap-1 whitespace-nowrap text-ink-2 hover:text-ink"
              >
                <AudioLines className="w-3 h-3 text-muted" /> Burst
              </button>
            )}
            <button
              type="button" onClick={onAudition}
              className="px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded-lg border border-line-strong bg-surface-active text-ink hover:border-amber-accent flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Play className="w-3 h-3 text-amber-accent" fill="currentColor" /> Play {slotLabel} <span className="hidden md:inline">({slotIndex + 1})</span>
            </button>
            {totalSlots > 2 && onRemoveSlot && (
              <button type="button" onClick={onRemoveSlot} aria-label={`Remove Slot ${slotLabel}`} className="p-1.5 min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg border border-line bg-canvas text-muted hover:text-rose-500">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 min-w-0">
          <div className="p-1.5 rounded-lg bg-canvas border border-line shrink-0">
            <SwitchGlyph sw={sw} size={50} detailed />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button" aria-label={`Select Switch ${slotLabel}`} onClick={() => setPickerOpen(true)}
                className="flex-1 min-w-[160px] px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-sm font-semibold bg-canvas border border-line-strong rounded-lg text-ink flex items-center justify-between gap-2 hover:border-amber-accent transition-colors text-left"
              >
                <span className="line-clamp-2 leading-snug break-words">{sw.name}</span>
                <span className="text-[11px] font-normal text-muted flex items-center gap-1 shrink-0">
                  <SlidersHorizontal className="w-3 h-3" />
                  Browse
                  <ChevronDown className="w-3.5 h-3.5" />
                </span>
              </button>
              {!isSlotA && sw.id !== slotASwitchId && (
                <button
                  type="button" onClick={() => onChangeSwitch(slotASwitchId)} title="Load Slot A's switch here to compare sources or mods"
                  className="px-2.5 sm:px-2 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-[11px] font-medium rounded-lg border border-line bg-canvas text-muted hover:text-ink whitespace-nowrap shrink-0"
                >
                  Same as A
                </button>
              )}
            </div>
            <div className="text-xs text-muted flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
              <span>{sw.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize font-medium text-ink-2">{sw.soundProfile}</span>
              <span aria-hidden="true">·</span>
              <span>{quick.feelBadge}</span>
              <span aria-hidden="true">·</span>
              <span
                className="font-mono text-[10px] text-subtle"
                title="Best scraped metadata/spec source for this switch; active audio playback source is shown below."
              >
                Catalog: {bestScraper.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-ink-3 leading-snug font-mono tabular-nums">
              <span>{sw.actuationForce}g / {!effectiveMods.bypassed && effectiveMods.springSwapWeight ? `${effectiveMods.springSwapWeight}g swap` : `${sw.bottomOutForce}g`}</span>
              <span aria-hidden="true">·</span>
              <span>{sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}mm</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <span>Tier</span>
                <TierGradeBadge grade={quick.ratings.tierGrade ?? 'A'} />
                <span title="Estimated loudness (modeled, not SPL-meter measured)">(~{intel.estDba} dBA est.)</span>
              </span>
              {modsActive && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-tint" title="Active mods are simulated via real-time RBJ biquad DSP.">Mod Sim</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-canvas border border-line-soft space-y-1">
          <p className="text-xs text-ink-3 leading-relaxed line-clamp-3">{quick.shortDesc}</p>
          <div className="text-[11px] text-muted leading-relaxed">
            Materials: <span className="text-ink-2">{sw.stemMaterial} stem / {sw.bottomHousing}</span> · Best for: {quick.bestFor}
          </div>
          {costPrediction && (
            <div className="pt-1 border-t border-line-soft flex flex-wrap items-center gap-x-3 gap-y-1">
              <CostTierBadge cost={costPrediction.totalTier} prefix="Est. Build:" />
              <CostTierBadge cost={costPrediction.switchTier} prefix="Sw:" showLabel={false} />
              <CostTierBadge cost={costPrediction.modsTier} prefix="Cfg:" showLabel={false} />
            </div>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <label className="text-[11px] text-muted">
              {isSlotA ? (lockSameProvider ? 'Shared Recording Source (Auto-Matched)' : 'Recording Source A') : `Recording Source ${slotLabel}`}
            </label>
            <ProvenanceBadge
              kind={!isSlotA && !isSameSource ? 'mixed' : providerProv.kind}
              label={!isSlotA && !isSameSource ? `Mixed · ${providerProv.label}` : providerProv.label}
              title={
                !isSlotA && !isSameSource
                  ? `Mixed source: rig differs from Slot A — tonal differences may reflect mic/desk/case. ${providerProv.detail}`
                  : providerProv.detail
              }
              showIcon={false}
            />
          </div>
          <select
            aria-label={`Provider for Switch ${slotLabel}`} value={effectiveProvider?.providerId || ''}
            onChange={(e) => onChangeProvider(e.target.value)}
            className="w-full max-w-full min-w-0 px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded-lg text-ink-3 truncate"
          >
            {sw.providers.map((p) => (
              <option key={p.providerId} value={p.providerId}>
                {p.providerName} — {p.boardContext}
                {!isSlotA && p.providerId !== targetProviderId ? ' (Different source)' : ''}
              </option>
            ))}
          </select>
          {(isDspFallbackSlot || (!isSlotA && !isSameSource) || (effectiveProvider?.providerId === 'keybumps-studio' && !effectiveProvider.audioUrl)) && (
            <p className="text-[10px] text-subtle leading-snug">
              {isDspFallbackSlot
                ? 'Simulated fallback: no shared scraped mic rig, so SwitchLab Physical DSP generates this slot.'
                : !isSlotA && !isSameSource
                  ? 'Mixed source: mic/board rig differs from Slot A — compare tone with caution.'
                  : 'Curated spec reference: no raw WAV attached, so playback uses SwitchLab Physical DSP.'}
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
        />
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
    </>
  );
}
