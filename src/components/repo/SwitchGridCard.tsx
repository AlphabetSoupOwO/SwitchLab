import { memo } from 'react';
import { AudioLines, GitCompare, Layers, Play, Star, Trophy } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import { classifySwitchProvenance } from '../../utils/provenance';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { formatLubeOptionsLabel, formatMountPinsLabel, summarizeMergedVariants } from '../../utils/switchVariants';
import { getQuarantineInfo } from '../../utils/switchQuarantine';
import { CostTierBadge } from '../CostTierBadge';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { QuarantineBadge } from '../QuarantineBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { TierGradeBadge } from './TierGradeBadge';

interface SwitchGridCardProps {
  sw: SwitchProfile;
  isSelected: boolean;
  compareSlotLabel: string | null;
  isFavorite: boolean;
  bracketWinCount?: number;
  showCostPredictor?: boolean;
  culledDupCount?: number;
  onInspectDuplicates?: (name: string) => void;
  onSelect: (sw: SwitchProfile) => void;
  onAudition: (sw: SwitchProfile) => void;
  onTypingBurst?: (sw: SwitchProfile) => void;
  onToggleCompare: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRemoveWinner?: (id: string) => void;
}

export const SwitchGridCard = memo(function SwitchGridCard({
  sw,
  isSelected,
  compareSlotLabel,
  isFavorite,
  bracketWinCount = 0,
  showCostPredictor = false,
  culledDupCount = 0,
  onInspectDuplicates,
  onSelect,
  onAudition,
  onTypingBurst,
  onToggleCompare,
  onToggleFavorite,
  onRemoveWinner,
}: SwitchGridCardProps) {
  const summary = getSwitchQuickSummary(sw);
  const intel = deriveSwitchIntelligence(sw);
  const bestScraper = scoreSwitchCandidate(sw);
  const prov = classifySwitchProvenance(sw);
  const costTier = showCostPredictor ? estimateSwitchCostTier(sw) : null;
  const tierGrade = summary.ratings.tierGrade ?? 'A';
  const quarantineInfo = getQuarantineInfo(sw);
  const isQuarantined = quarantineInfo !== null;
  const variantTooltip = summarizeMergedVariants(sw.mergedVariants).join(' · ') || undefined;

  return (
    <article
      className={`h-[246px] virtual-card-contain flex flex-col justify-between p-3.5 sm:p-4 rounded-xl border ${
        isSelected
          ? 'bg-surface-active border-amber-accent ring-1 ring-amber-accent/40'
          : isQuarantined
            ? 'bg-surface/90 border-dashed border-rose-500/45 hover:border-rose-400/75 studio-card'
            : 'bg-surface border-line hover:border-line-strong studio-card'
      }`}
    >
      <div className="space-y-2.5 min-h-0 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2.5">
          <button type="button" onClick={() => onSelect(sw)} className="flex items-center gap-2.5 sm:gap-3 text-left min-w-0 flex-1">
            <div className="p-1.5 rounded-lg bg-canvas border border-line shrink-0">
              <SwitchGlyph sw={sw} size={42} detailed={false} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] text-muted flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug min-w-0">
                <span className="truncate max-w-[110px] sm:max-w-[140px]">{sw.brand}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize whitespace-nowrap">{sw.type}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize text-ink-2 font-medium whitespace-nowrap">{sw.soundProfile}</span>
                {costTier && (
                  <>
                    <span aria-hidden="true">·</span>
                    <CostTierBadge cost={costTier} showLabel={false} />
                  </>
                )}
              </div>
              <h3 className="text-sm font-semibold text-ink leading-snug line-clamp-2 break-words mt-0.5" title={sw.name}>
                {sw.name}
              </h3>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            <button
              type="button"
              aria-label={`Audition ${sw.name}`}
              onClick={() => onAudition(sw)}
              className="p-2.5 sm:p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg bg-amber-soft border border-amber-mid text-amber-tint hover:bg-cta hover:text-cta-ink transition-colors"
            >
              <Play className="w-3.5 h-3.5" fill="currentColor" />
            </button>
            {onTypingBurst && (
              <button
                type="button"
                aria-label={`Burst ${sw.name}`}
                onClick={() => onTypingBurst(sw)}
                className="p-2.5 sm:p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg bg-canvas border border-line text-muted hover:text-ink hover:border-line-strong transition-colors"
              >
                <AudioLines className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <button type="button" onClick={() => onSelect(sw)} className="text-left flex flex-col flex-1 min-h-0 w-full gap-2">
          <p className="text-xs text-muted leading-relaxed line-clamp-2">{summary.shortDesc}</p>
          <div className="mt-auto pt-2 border-t border-line-soft space-y-1 text-[11px] leading-snug">
            <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-muted">
              <span className="truncate">{sw.actuationForce}g / {sw.bottomOutForce}g · {sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}mm</span>
              <span className="font-sans text-ink-3 whitespace-nowrap shrink-0" title={variantTooltip}>
                {formatLubeOptionsLabel(sw, true)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="font-mono text-subtle whitespace-nowrap shrink-0" title={variantTooltip}>
                {formatMountPinsLabel(sw)}
              </span>
              {quarantineInfo ? (
                <div className="inline-flex items-center gap-1.5 min-w-0">
                  <QuarantineBadge
                    iconOnly
                    sourceLabel={bestScraper.label}
                    reason={quarantineInfo.reason}
                    detail={quarantineInfo.detail}
                    score={quarantineInfo.anomalyScore}
                  />
                  <ProvenanceBadge kind={prov.kind} label={bestScraper.label} title={prov.detail} showIcon={false} className="truncate max-w-[132px]" />
                </div>
              ) : (
                <ProvenanceBadge kind={prov.kind} label={bestScraper.label} title={prov.detail} showIcon={false} className="truncate max-w-[148px]" />
              )}
            </div>
          </div>
        </button>
      </div>

      <div className="pt-2.5 mt-2 border-t border-line-soft flex items-center justify-between gap-2 text-xs shrink-0 min-w-0">
        <div
          className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-subtle leading-snug min-w-0"
          title="Modeled SwitchLab rating & acoustic loudness estimate (not a lab measurement)."
        >
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="hidden sm:inline">Tier</span>
            <TierGradeBadge grade={tierGrade} />
            <span className="text-ink-2 font-medium">({summary.ratings.overall})</span>
          </span>
          <span aria-hidden="true" className="shrink-0">·</span>
          <span className="whitespace-nowrap">~{intel.estDba}dBA</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {culledDupCount > 0 && onInspectDuplicates && (
            <button
              type="button"
              onClick={() => onInspectDuplicates(sw.name)}
              title="Inspect merged duplicate sources"
              className="h-[36px] sm:h-[26px] px-2 rounded border border-line bg-canvas text-muted hover:text-ink text-[10px] sm:text-[11px] font-mono inline-flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Layers className="w-3 h-3" />+{culledDupCount}
            </button>
          )}
          {bracketWinCount > 0 && (
            <button
              type="button"
              onClick={() => onRemoveWinner?.(sw.id)}
              aria-label={`Remove ${sw.name} from bracket winners`}
              title={`Bracket winner (${bracketWinCount}) — click to remove`}
              className="h-[36px] sm:h-[26px] min-w-[30px] sm:min-w-[26px] px-1.5 inline-flex items-center justify-center gap-0.5 rounded border border-amber-mid text-amber-tint bg-amber-soft hover:border-rose-400 hover:text-rose-300 transition-colors"
            >
              <Trophy className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
              {bracketWinCount > 1 && <span className="text-[10px] font-mono font-semibold">×{bracketWinCount}</span>}
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleFavorite(sw.id)}
            aria-label={isFavorite ? `Remove ${sw.name} from favorites` : `Save ${sw.name}`}
            className={`h-[36px] sm:h-[26px] w-[32px] sm:w-[26px] inline-flex items-center justify-center rounded border transition-colors ${
              isFavorite ? 'border-amber-mid text-amber-tint bg-amber-soft' : 'border-line text-subtle hover:text-ink'
            }`}
          >
            <Star className="w-3.5 h-3.5 sm:w-3 sm:h-3" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => onToggleCompare(sw.id)}
            title={compareSlotLabel ? `Remove from Compare Lab (Slot ${compareSlotLabel})` : 'Push to Compare Lab'}
            className={`h-[36px] sm:h-[26px] px-2 rounded border text-[11px] font-medium transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap ${
              compareSlotLabel
                ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                : 'border-line text-muted hover:text-ink'
            }`}
          >
            <GitCompare className="w-3 h-3 shrink-0" />
            <span>{compareSlotLabel ? `Slot ${compareSlotLabel}` : 'Compare'}</span>
          </button>
        </div>
      </div>
    </article>
  );
});
