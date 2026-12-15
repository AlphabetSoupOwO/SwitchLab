import { useMemo, useState } from 'react';
import { AlertTriangle, AudioLines, ChevronDown, Copy, Play, SlidersHorizontal, X } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor, getSlotButtonStyle } from '../../utils/compareSlots';
import { predictBuildCost } from '../../utils/costPredictor';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { CostTierBadge } from '../CostTierBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { SwitchPickerModal } from '../picker/SwitchPickerModal';
import { CompareSlotModEditor } from './CompareSlotModEditor';

interface CompareSlotCardProps {
  slotLabel: string;
  slotIndex: number;
  accent: string;
  totalSlots: number;
  canAddSlot: boolean;
  canCustomizeSlot: boolean;
  isAdvanced?: boolean;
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
  isSimple?: boolean;
  showCostPredictor?: boolean;
  onChangeSwitch: (switchId: string) => void;
  onChangeProvider: (providerId: string) => void;
  onChangeModsOverride: (next: ModRackState | null) => void;
  onCloneSlot?: () => void;
  onRemoveSlot?: () => void;
  onAudition: () => void;
  onTypingBurst?: () => void;
}

export function CompareSlotCard({
  slotLabel, slotIndex, accent, totalSlots, canAddSlot, canCustomizeSlot, isAdvanced, sw, slotASwitchId,
  availableSwitches, globalMods, effectiveMods, modsOverride, modSummary, savedPresets,
  effectiveProvider, targetProviderId, targetProviderName, lockSameProvider, isSameSource, isSimple, showCostPredictor = false,
  onChangeSwitch, onChangeProvider, onChangeModsOverride, onCloneSlot, onRemoveSlot, onAudition, onTypingBurst,
}: CompareSlotCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const isDark = useIsDarkTheme();
  const readableAccent = getReadableSlotColor(accent, isDark);
  const isSlotA = slotIndex === 0;
  const isSameSwitchVariant = !isSlotA && sw.id === slotASwitchId;
  const quick = useMemo(() => getSwitchQuickSummary(sw), [sw]);
  const intel = useMemo(() => deriveSwitchIntelligence(sw), [sw]);
  const bestScraper = useMemo(() => scoreSwitchCandidate(sw), [sw]);
  const costPrediction = useMemo(() => (showCostPredictor ? predictBuildCost(sw, effectiveMods) : null), [showCostPredictor, sw, effectiveMods]);

  const pickerSubtitle = !isSlotA && lockSameProvider && targetProviderName
    ? `Filtered to ${availableSwitches.length} switches sharing "${targetProviderName}" (pick any switch, including Slot A's).`
    : 'Classified by switch mechanism and sound signature — click Hear to preview before selecting.';

  return (
    <>
      <div className="bg-surface border rounded-lg p-3.5 sm:p-4 space-y-3.5 studio-card min-w-0" style={{ borderColor: `${accent}66` }}>
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-semibold whitespace-nowrap" style={{ color: readableAccent }}>
              {isSlotA ? 'SLOT A · REF' : `SLOT ${slotLabel}`}
            </span>
            {isSameSwitchVariant && (
              <span className="text-[11px] font-medium text-indigo-accent whitespace-nowrap">Same Switch</span>
            )}
            {!isSlotA && !isSameSource && (
              <span className="text-[11px] font-medium text-amber-accent flex items-center gap-1 whitespace-nowrap">
                <AlertTriangle className="w-3 h-3" /> Diff Source
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
            {canCustomizeSlot && canAddSlot && onCloneSlot && (
              <button
                type="button" onClick={onCloneSlot} title="Clone this switch into a new slot to compare different sources or mods"
                className="px-2.5 sm:px-2 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-[11px] font-medium rounded border border-line-strong bg-canvas text-ink-3 hover:border-[#0E7490] dark:hover:border-[#06B6D4] flex items-center gap-1 whitespace-nowrap"
              >
                <Copy className="w-3 h-3" /> Clone
              </button>
            )}
            {onTypingBurst && (
              <button
                type="button" onClick={onTypingBurst}
                className="px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded border bg-canvas flex items-center gap-1 whitespace-nowrap text-ink-2 hover:text-ink"
                style={{ borderColor: `${readableAccent}77` }}
              >
                <AudioLines className="w-3 h-3" style={{ color: readableAccent }} /> Burst
              </button>
            )}
            <button
              type="button" onClick={onAudition}
              className="px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded flex items-center gap-1.5 whitespace-nowrap hover:opacity-90"
              style={getSlotButtonStyle(accent, isDark)}
            >
              <Play className="w-3 h-3" fill="currentColor" /> Play {slotLabel} <span className="hidden md:inline">({slotIndex + 1})</span>
            </button>
            {totalSlots > 2 && onRemoveSlot && (
              <button type="button" onClick={onRemoveSlot} aria-label={`Remove Slot ${slotLabel}`} className="p-2 sm:p-1.5 min-w-[38px] min-h-[38px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded border border-line bg-canvas text-muted hover:text-rose-500 hover:border-rose-400/50">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 min-w-0">
          <div className="p-1.5 rounded-md bg-canvas border border-line shrink-0">
            <SwitchGlyph sw={sw} size={52} detailed />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button" aria-label={`Select Switch ${slotLabel}`} onClick={() => setPickerOpen(true)}
                className="flex-1 min-w-[160px] px-2.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-sm font-semibold bg-canvas border border-line-strong rounded text-ink flex items-center justify-between gap-2 hover:border-muted transition-colors text-left"
              >
                <span className="line-clamp-2 leading-snug break-words">{sw.name}</span>
                <span className="text-[11px] font-normal text-muted flex items-center gap-1 shrink-0">
                  <SlidersHorizontal className="w-3 h-3" style={{ color: readableAccent }} />
                  Browse
                  <ChevronDown className="w-3.5 h-3.5" />
                </span>
              </button>
              {canCustomizeSlot && !isSlotA && sw.id !== slotASwitchId && (
                <button
                  type="button" onClick={() => onChangeSwitch(slotASwitchId)} title="Load Slot A's switch here to compare sources or mods"
                  className="px-2.5 sm:px-2 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-[11px] font-medium rounded border border-line-strong bg-canvas text-muted hover:text-ink hover:border-[#06B6D4] whitespace-nowrap shrink-0"
                >
                  Same as A
                </button>
              )}
            </div>
            <div className="text-xs text-muted flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
              <span>{sw.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize font-medium" style={{ color: readableAccent }}>{sw.soundProfile}</span>
              <span aria-hidden="true">·</span>
              <span>{quick.feelBadge}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[10px] text-subtle">{bestScraper.label}</span>
            </div>
            <div className={`text-[11px] text-ink-3 leading-snug ${isSimple ? '' : 'font-mono tabular-nums'}`}>
              {isSimple
                ? `${quick.effortAnalogy} · ${quick.loudnessLabel}`
                : `${sw.actuationForce}g / ${!effectiveMods.bypassed && effectiveMods.springSwapWeight ? `${effectiveMods.springSwapWeight}g swap` : `${sw.bottomOutForce}g`} · ${sw.preTravel.toFixed(1)}–${sw.totalTravel.toFixed(1)}mm · Tier ${quick.ratings.tierGrade ?? 'A'} (~${intel.estDba} dBA)`}
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-md bg-canvas border border-line-soft space-y-1">
          <p className="text-xs text-ink-3 leading-relaxed line-clamp-4">{isSimple ? quick.soundCue : quick.shortDesc}</p>
          <div className="text-[11px] text-muted leading-relaxed">
            {!isSimple && <>Materials: <span className="text-ink-2">{sw.stemMaterial} stem / {sw.bottomHousing}</span> · </>}
            Best for: {quick.bestFor}
          </div>
          {costPrediction && (
            <div className="pt-1 border-t border-line-soft flex flex-wrap items-center gap-x-3 gap-y-1">
              <CostTierBadge cost={costPrediction.totalTier} prefix="Est. Build:" />
              <CostTierBadge cost={costPrediction.switchTier} prefix="Sw:" showLabel={false} />
              <CostTierBadge cost={costPrediction.modsTier} prefix="Cfg:" showLabel={false} />
            </div>
          )}
        </div>

        {isSlotA || !lockSameProvider || canCustomizeSlot ? (
          <div className="space-y-1">
            <label className="text-[11px] text-muted block">
              {isSlotA ? (lockSameProvider ? 'Shared Recording Source (Filters Other Slots)' : 'Recording Source A') : `Recording Source ${slotLabel}`}
            </label>
            <select
              aria-label={`Provider for Switch ${slotLabel}`} value={effectiveProvider?.providerId || ''}
              onChange={(e) => onChangeProvider(e.target.value)}
              className="w-full max-w-full min-w-0 px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded text-ink-3 truncate"
            >
              {sw.providers.map((p) => (
                <option key={p.providerId} value={p.providerId}>
                  {p.providerName} — {p.boardContext}
                  {!isSlotA && p.providerId !== targetProviderId ? ' (Different source)' : ''}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="space-y-1">
            <span className="text-[11px] text-muted block">Matched Source {slotLabel}</span>
            <div className="text-xs text-ink-3 px-2.5 py-1.5 rounded bg-canvas border border-line-soft leading-snug">
              {effectiveProvider?.providerName} — {effectiveProvider?.boardContext}
            </div>
          </div>
        )}

        {canCustomizeSlot && (
          <CompareSlotModEditor
            slotLabel={slotLabel} accent={accent} isAdvanced={isAdvanced} globalMods={globalMods}
            modsOverride={modsOverride} modSummary={modSummary} savedPresets={savedPresets}
            onChangeModsOverride={onChangeModsOverride}
          />
        )}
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
