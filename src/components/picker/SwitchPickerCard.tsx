import { Check, Volume2 } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { CostTierBadge } from '../CostTierBadge';
import { SwitchGlyph } from '../SwitchGlyph';

interface SwitchPickerCardProps {
  sw: SwitchProfile;
  isSelected: boolean;
  sourceNote?: string;
  showCostPredictor?: boolean;
  onSelect: () => void;
  onPreviewSound: () => void;
}

export function SwitchPickerCard({
  sw,
  isSelected,
  sourceNote,
  showCostPredictor = false,
  onSelect,
  onPreviewSound,
}: SwitchPickerCardProps) {
  const quick = getSwitchQuickSummary(sw);
  const bestScraper = scoreSwitchCandidate(sw);
  const costTier = showCostPredictor ? estimateSwitchCostTier(sw) : null;

  return (
    <div
      className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-colors min-w-0 ${
        isSelected
          ? 'bg-surface-active border-[#F59E0B]'
          : 'bg-canvas border-line hover:border-line-strong'
      }`}
    >
      <div className="space-y-2.5 min-w-0">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-1.5 rounded bg-surface border border-line shrink-0">
            <SwitchGlyph sw={sw} size={40} detailed />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <h4 className="text-sm font-bold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>
                {sw.name}
              </h4>
              {isSelected && <Check className="w-4 h-4 text-amber-accent shrink-0 mt-0.5" />}
            </div>
            <div className="text-[11px] text-muted flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug mt-0.5">
              <span>{sw.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{sw.type}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize text-cyan-accent font-medium">{sw.soundProfile}</span>
              <span aria-hidden="true">·</span>
              <span>{quick.feelBadge}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[10px] text-subtle">{bestScraper.label}</span>
              {costTier && (
                <>
                  <span aria-hidden="true">·</span>
                  <CostTierBadge cost={costTier} showLabel={false} />
                </>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-ink-3 leading-relaxed line-clamp-4">{quick.shortDesc}</p>

        <div className="text-[11px] font-mono tabular-nums text-muted flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug">
          <span className="text-amber-accent font-semibold">
            Tier {quick.ratings.tierGrade ?? 'A'} ({quick.ratings.overall})
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-ink-2">
            {sw.actuationForce}g / {sw.bottomOutForce}g
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}mm
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {sw.stemMaterial} / {sw.bottomHousing}
          </span>
          <span aria-hidden="true">·</span>
          <span>{sw.factoryLubed ? 'Factory Lubed' : 'Dry Stock'}</span>
        </div>

        {sourceNote && (
          <div className="text-[11px] text-amber-accent leading-snug">{sourceNote}</div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line min-w-0">
        <button
          type="button"
          onClick={onPreviewSound}
          className="px-3 py-2 sm:py-1.5 text-xs font-medium rounded border border-line-strong bg-surface text-ink-3 hover:border-[#06B6D4] hover:text-ink flex items-center gap-1.5 whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5 text-cyan-accent" />
          Hear
        </button>
        <button
          type="button"
          onClick={onSelect}
          className={`flex-1 py-2 sm:py-1.5 px-3 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
            isSelected
              ? 'bg-[#F59E0B] text-[#0B0D10]'
              : 'bg-panel border border-line-strong text-ink hover:bg-[#F59E0B] hover:text-[#0B0D10] hover:border-[#F59E0B]'
          }`}
        >
          {isSelected ? 'Selected' : 'Use This Switch'}
        </button>
      </div>
    </div>
  );
}
