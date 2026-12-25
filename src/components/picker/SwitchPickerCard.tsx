import { memo } from 'react';
import { Check, Volume2 } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { getQuarantineInfo } from '../../utils/switchQuarantine';
import { CostTierBadge } from '../CostTierBadge';
import { QuarantineBadge } from '../QuarantineBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { TierGradeBadge } from '../repo/TierGradeBadge';

interface SwitchPickerCardProps {
  sw: SwitchProfile;
  isSelected: boolean;
  sourceNote?: string;
  showCostPredictor?: boolean;
  onSelect: () => void;
  onPreviewSound: () => void;
}

export const SwitchPickerCard = memo(function SwitchPickerCard({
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
  const quarantineInfo = getQuarantineInfo(sw);

  return (
    <div
      className={`h-[214px] virtual-card-contain rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors min-w-0 ${
        isSelected
          ? 'bg-surface-active border-amber-accent ring-1 ring-amber-accent/35'
          : quarantineInfo
            ? 'bg-canvas/90 border-dashed border-rose-500/45 hover:border-rose-400/75'
            : 'bg-canvas border-line hover:border-line-strong'
      }`}
    >
      <div className="space-y-2 min-w-0 min-h-0">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-surface border border-line shrink-0">
            <SwitchGlyph sw={sw} size={38} detailed={false} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <h4 className="text-sm font-bold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>
                {sw.name}
              </h4>
              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                {quarantineInfo && (
                  <QuarantineBadge
                    iconOnly
                    sourceLabel={bestScraper.label}
                    reason={quarantineInfo.reason}
                    detail={quarantineInfo.detail}
                    score={quarantineInfo.anomalyScore}
                  />
                )}
                {isSelected && <Check className="w-4 h-4 text-amber-accent shrink-0" />}
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-muted leading-snug mt-0.5 min-w-0">
              <span className="truncate min-w-0">
                {sw.brand} · <span className="capitalize">{sw.type}</span> · <span className="capitalize text-amber-accent font-medium">{sw.soundProfile}</span> · {bestScraper.label}
              </span>
              {costTier && (
                <>
                  <span aria-hidden="true" className="shrink-0">·</span>
                  <CostTierBadge cost={costTier} showLabel={false} />
                </>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-ink-3 leading-relaxed line-clamp-2">{quick.shortDesc}</p>

        <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-muted truncate leading-snug">
          <span className="inline-flex items-center gap-1 shrink-0 text-amber-accent font-semibold">
            <TierGradeBadge grade={quick.ratings.tierGrade ?? 'A'} />
            <span>({quick.ratings.overall})</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-ink-2">{sw.actuationForce}g/{sw.bottomOutForce}g</span>
          <span aria-hidden="true">·</span>
          <span>{sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}mm</span>
          <span aria-hidden="true">·</span>
          <span>{sw.factoryLubed ? 'Lubed' : 'Dry'}</span>
        </div>

        {sourceNote && (
          <div className="text-[11px] text-subtle truncate leading-snug" title={sourceNote}>
            {sourceNote}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-line min-w-0 shrink-0">
        <button
          type="button"
          onClick={onPreviewSound}
          className="px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:border-amber-accent flex items-center gap-1.5 whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          Hear
        </button>
        <button
          type="button"
          onClick={onSelect}
          className={`flex-1 py-2 sm:py-1.5 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            isSelected
              ? 'bg-cta text-cta-ink'
              : 'bg-surface border border-line-strong text-ink hover:bg-cta hover:text-cta-ink hover:border-cta'
          }`}
        >
          {isSelected ? 'Selected' : 'Use This Switch'}
        </button>
      </div>
    </div>
  );
});
