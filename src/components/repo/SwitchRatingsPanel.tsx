import type { ComplexityLevel, SwitchDerivedRatings, SwitchProfile } from '../../types/switch';
import type { SwitchIntelligence } from '../../utils/switchIntelligence';
import type { CatalogPercentiles } from '../../utils/switchPercentiles';
import { classifyRatingsProvenance } from '../../utils/provenance';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { TierGradeBadge } from './TierGradeBadge';

interface SwitchRatingsPanelProps {
  sw: SwitchProfile;
  ratings: SwitchDerivedRatings;
  intel: SwitchIntelligence;
  percentiles: CatalogPercentiles;
  complexity: ComplexityLevel;
}

function friendlyWord(score: number): string {
  if (score >= 84) return 'Excellent';
  if (score >= 70) return 'Great';
  if (score >= 55) return 'Balanced';
  return 'Modest';
}

export function SwitchRatingsPanel({ sw, ratings, intel, percentiles, complexity }: SwitchRatingsPanelProps) {
  const quiet = ratings.quietness ?? 65;
  const speed = ratings.speed ?? 72;
  const comfort = ratings.comfort ?? 74;
  const stock = ratings.stockReadiness ?? 72;
  const grade = ratings.tierGrade ?? 'A';
  const ratingsProv = classifyRatingsProvenance(ratings, sw);

  if (complexity === 'simple') {
    const simpleBars: Array<{ label: string; score: number }> = [
      { label: 'Typing Comfort', score: comfort },
      { label: 'Office Quietness', score: quiet },
      { label: 'Gaming Speed', score: speed },
      { label: 'Ready Out of Box', score: stock },
    ];
    return (
      <div className="py-2.5 border-y border-line-soft space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink">Switch Quick Ratings</span>
            <ProvenanceBadge kind={ratingsProv.kind} label={sw.sourceOrigin === 'curated' ? 'Est. · Curated Ref' : 'Est. Model'} title={ratingsProv.detail} showIcon={false} />
          </div>
          <span className="text-amber-accent font-medium">{intel.simpleVerdictLine}</span>
        </div>
        <div className="grid grid-cols-2 @xl/workspace:grid-cols-4 gap-3 text-xs">
          {simpleBars.map((b) => (
            <div key={b.label} className="space-y-1">
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <span className="text-subtle">{b.label}</span>
                <span className="text-ink-2 font-medium">{friendlyWord(b.score)}</span>
              </div>
              <div className="h-1.5 rounded-sm bg-canvas border border-line-soft overflow-hidden">
                <div className="h-full bg-cta" style={{ width: `${b.score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isStudioPlus = complexity === 'pro' || complexity === 'advanced';
  const categories: Array<{ label: string; val: number; accent: string; pctNote?: string }> = [
    { label: 'Smoothness', val: ratings.smoothness, accent: 'bg-cta', pctNote: `Top ${percentiles.smoothnessTopPct}%` },
    { label: 'Warmth / Thock', val: ratings.warmth, accent: 'bg-cta/85', pctNote: `Top ${percentiles.warmthTopPct}%` },
    { label: 'Crispness / Snap', val: ratings.crispness, accent: 'bg-cta/75' },
    { label: 'Stability & Control', val: ratings.control, accent: 'bg-cta/90' },
    { label: 'Quietness', val: quiet, accent: 'bg-cta/65', pctNote: `Top ${percentiles.quietnessTopPct}%` },
    { label: 'Gaming Speed', val: speed, accent: 'bg-cta/80', pctNote: `Top ${percentiles.speedTopPct}%` },
    ...(isStudioPlus
      ? [
          { label: 'Typing Comfort', val: comfort, accent: 'bg-cta/95' },
          { label: 'Stock Readiness', val: stock, accent: 'bg-cta/70' },
        ]
      : []),
  ];

  return (
    <div className="py-3 border-y border-line-soft space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">Category Scorecard</span>
          <ProvenanceBadge
            kind={ratingsProv.kind}
            label={ratingsProv.label}
            title={ratingsProv.detail}
            showIcon={false}
          />
          <span aria-hidden="true" className="text-subtle">·</span>
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold text-ink-2">
            <span>Tier</span>
            <TierGradeBadge grade={grade} neutral />
            <span className="text-muted font-medium">({ratings.overall}/100)</span>
          </span>
          {sw.communityScore && (
            <>
              <span aria-hidden="true" className="text-subtle">·</span>
              <span
                title="Raw uncalibrated community scorecard value (typically 38–87), normalized onto SwitchLab's 100-pt scale inside the overall rating."
                className="font-mono tabular-nums text-muted"
              >
                Raw Community {sw.communityScore}/100 (uncalibrated)
              </span>
            </>
          )}
        </div>
        {isStudioPlus && (
          <div
            title="Weighted from attached evidence signals (52% baseline + Curated Ref, Measured WAV FFT, Measured Force CSV, Community Scorecard, and non-placeholder Polymer Specs). Not a per-unit lab tolerance."
            className="font-mono text-[11px] text-muted tabular-nums"
          >
            {intel.confidencePct}% Evidence Confidence · {intel.evidenceSignals.join(' + ')}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 @xl/workspace:grid-cols-3 @3xl/workspace:grid-cols-4 gap-3 text-xs">
        {categories.map((cat) => (
          <div key={cat.label} className="space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-1 text-[11px] min-w-0">
              <span className="text-subtle truncate">{cat.label}</span>
              <span className="font-mono tabular-nums text-ink font-semibold shrink-0 whitespace-nowrap">
                {cat.val}
                {isStudioPlus && cat.pctNote && (
                  <span className="text-muted font-normal ml-1">({cat.pctNote})</span>
                )}
              </span>
            </div>
            <div className="h-1.5 rounded-sm bg-canvas border border-line-soft overflow-hidden">
              <div className={`h-full ${cat.accent}`} style={{ width: `${cat.val}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
