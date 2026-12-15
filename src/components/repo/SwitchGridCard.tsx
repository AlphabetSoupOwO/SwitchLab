import { AudioLines, GitCompare, Layers, Play, Star } from 'lucide-react';
import type { ComplexityLevel, SwitchProfile } from '../../types/switch';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import { computeMechanicalCalculus } from '../../utils/mechanicalMath';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { CostTierBadge } from '../CostTierBadge';
import { SwitchGlyph } from '../SwitchGlyph';

interface SwitchGridCardProps {
  sw: SwitchProfile;
  isSelected: boolean;
  isA: boolean;
  isB: boolean;
  isFavorite: boolean;
  complexity: ComplexityLevel;
  showCostPredictor?: boolean;
  culledDupCount?: number;
  onInspectDuplicates?: () => void;
  onSelect: () => void;
  onAudition: () => void;
  onTypingBurst?: () => void;
  onAssignA: () => void;
  onAssignB: () => void;
  onToggleFavorite: () => void;
}

export function SwitchGridCard({
  sw,
  isSelected,
  isA,
  isB,
  isFavorite,
  complexity,
  showCostPredictor = false,
  culledDupCount = 0,
  onInspectDuplicates,
  onSelect,
  onAudition,
  onTypingBurst,
  onAssignA,
  onAssignB,
  onToggleFavorite,
}: SwitchGridCardProps) {
  const summary = getSwitchQuickSummary(sw);
  const intel = deriveSwitchIntelligence(sw);
  const bestScraper = scoreSwitchCandidate(sw);
  const costTier = showCostPredictor ? estimateSwitchCostTier(sw) : null;
  const mech = complexity === 'advanced' ? computeMechanicalCalculus(sw) : null;

  const shortEffort = summary.effortAnalogy.split('—')[0].trim();
  const shortVolume = summary.loudnessLabel.split('—')[0].trim();
  const tierGrade = summary.ratings.tierGrade ?? 'A';
  const topRole = intel.useCases[0]?.label || 'Daily Typing';

  return (
    <article
      className={`flex flex-col justify-between p-4 rounded-lg border transition-colors studio-card ${
        isSelected
          ? 'bg-surface-active border-[#B45309]/70 dark:border-[#F59E0B]/70'
          : 'bg-surface border-line hover:border-line-strong'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2.5">
          <button type="button" onClick={onSelect} className="flex items-start gap-3 text-left min-w-0 flex-1">
            <div className="p-1.5 rounded-md bg-canvas border border-line shrink-0">
              <SwitchGlyph sw={sw} size={44} detailed />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
                <span>{sw.brand}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{sw.type}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize text-amber-accent font-medium">{sw.soundProfile}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[10px] text-subtle">{bestScraper.label}</span>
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
              <div className="text-[11px] text-cyan-accent leading-snug mt-0.5">{summary.feelBadge}</div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label={`Audition ${sw.name}`}
              onClick={onAudition}
              className="p-2.5 sm:p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-md bg-canvas border border-line text-amber-accent hover:border-[#F59E0B] transition-colors"
            >
              <Play className="w-3.5 h-3.5" fill="currentColor" />
            </button>
            {onTypingBurst && (
              <button
                type="button"
                aria-label={`Burst ${sw.name}`}
                onClick={onTypingBurst}
                className="p-2.5 sm:p-2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-md bg-canvas border border-line text-cyan-accent hover:border-[#06B6D4] transition-colors"
              >
                <AudioLines className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <p className="text-xs text-muted leading-relaxed line-clamp-4">{summary.shortDesc}</p>

        {complexity === 'simple' ? (
          <div className="pt-2 border-t border-line-soft flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted leading-snug">
            <span>{summary.soundCue}</span>
            <span className="shrink-0 text-ink-3 font-medium">{shortVolume}</span>
          </div>
        ) : (
          <div className="pt-2 border-t border-line-soft flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-muted leading-snug">
            <span>{sw.actuationForce}g / {sw.bottomOutForce}g</span>
            <span>{sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}mm</span>
            <span className="font-sans text-ink-3">{sw.factoryLubed ? 'Lubed' : 'Dry'} · {sw.stemMaterial}</span>
          </div>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-line-soft flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-subtle font-mono tabular-nums leading-snug min-w-0">
          {complexity === 'simple'
            ? `${shortEffort} · ${topRole}`
            : complexity === 'advanced' && mech
              ? `Tier ${tierGrade} (${summary.ratings.overall}) · ~${intel.estDba}dBA · ${sw.acousticSignature.fundamentalHz}Hz · k=${mech.springRateGfPerMm} · ${mech.totalWorkMj}mJ · R²=${mech.linearityR2}`
              : complexity === 'pro'
                ? `Tier ${tierGrade} (${summary.ratings.overall}) · ~${intel.estDba}dBA · ${sw.acousticSignature.fundamentalHz}Hz · ${sw.acousticSignature.decayMs}ms · ${sw.mountPins}`
                : `Tier ${tierGrade} (${summary.ratings.overall}/100) · ~${intel.estDba}dBA · ${topRole}`}
        </span>
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {complexity === 'advanced' && culledDupCount > 0 && onInspectDuplicates && (
            <button
              type="button"
              onClick={onInspectDuplicates}
              title="Inspect culled duplicate scrapers"
              className="min-h-[36px] sm:min-h-0 px-2 py-1.5 sm:py-1 rounded border border-[#0E7490]/45 bg-cyan-soft text-cyan-accent text-[11px] font-mono flex items-center gap-1 hover:opacity-90 whitespace-nowrap"
            >
              <Layers className="w-3 h-3" />+{culledDupCount}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label="Favorite"
            className={`p-2 sm:p-1.5 min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded border ${
              isFavorite ? 'border-[#F59E0B]/60 text-amber-accent bg-[#F59E0B]/10' : 'border-line text-subtle hover:text-ink'
            }`}
          >
            <Star className="w-3.5 h-3.5 sm:w-3 sm:h-3" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={onAssignA}
            className={`min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded border text-[11px] font-mono transition-colors flex items-center ${
              isA ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-amber-tint font-semibold' : 'border-line text-muted hover:text-ink'
            }`}
          >
            <GitCompare className="w-3 h-3 inline mr-1" />A
          </button>
          <button
            type="button"
            onClick={onAssignB}
            className={`min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded border text-[11px] font-mono transition-colors flex items-center ${
              isB ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint font-semibold' : 'border-line text-muted hover:text-ink'
            }`}
          >
            B
          </button>
        </div>
      </div>
    </article>
  );
}
