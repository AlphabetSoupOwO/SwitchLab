import type { ComplexityLevel, SwitchDerivedRatings, SwitchProfile } from '../../types/switch';
import type { SwitchIntelligence } from '../../utils/switchIntelligence';
import type { CatalogPercentiles } from '../../utils/switchPercentiles';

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
          <span className="font-semibold text-ink">Switch Quick Ratings</span>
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
                <div className="h-full bg-[#B45309] dark:bg-[#F59E0B]" style={{ width: `${b.score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isStudioPlus = complexity === 'pro' || complexity === 'advanced';
  const categories: Array<{ label: string; val: number; accent: string; pctNote?: string }> = [
    { label: 'Smoothness', val: ratings.smoothness, accent: 'bg-[#0E7490] dark:bg-[#06B6D4]', pctNote: `Top ${percentiles.smoothnessTopPct}%` },
    { label: 'Warmth / Thock', val: ratings.warmth, accent: 'bg-[#B45309] dark:bg-[#F59E0B]', pctNote: `Top ${percentiles.warmthTopPct}%` },
    { label: 'Crispness / Snap', val: ratings.crispness, accent: 'bg-[#4338CA] dark:bg-[#818CF8]' },
    { label: 'Stability & Control', val: ratings.control, accent: 'bg-[#047857] dark:bg-[#10B981]' },
    { label: 'Quietness', val: quiet, accent: 'bg-[#0E7490] dark:bg-[#22D3EE]', pctNote: `Top ${percentiles.quietnessTopPct}%` },
    { label: 'Gaming Speed', val: speed, accent: 'bg-[#B45309] dark:bg-[#FBBF24]', pctNote: `Top ${percentiles.speedTopPct}%` },
    ...(isStudioPlus
      ? [
          { label: 'Typing Comfort', val: comfort, accent: 'bg-[#047857] dark:bg-[#34D399]' },
          { label: 'Stock Readiness', val: stock, accent: 'bg-[#4338CA] dark:bg-[#A5B4FC]' },
        ]
      : []),
  ];

  return (
    <div className="py-3 border-y border-line-soft space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">Category Scorecard</span>
          <span aria-hidden="true" className="text-subtle">·</span>
          <span className="font-mono tabular-nums font-semibold text-amber-accent">
            Tier {grade} ({ratings.overall}/100)
          </span>
          {sw.communityScore && (
            <>
              <span aria-hidden="true" className="text-subtle">·</span>
              <span className="font-mono tabular-nums text-muted">Benchmark {sw.communityScore}/100</span>
            </>
          )}
        </div>
        {isStudioPlus && (
          <div className="font-mono text-[11px] text-cyan-accent tabular-nums">
            {intel.confidencePct}% Evidence Confidence · {intel.evidenceSignals.join(' + ')}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 @xl/workspace:grid-cols-3 @3xl/workspace:grid-cols-4 gap-3 text-xs">
        {categories.map((cat) => (
          <div key={cat.label} className="space-y-1">
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <span className="text-subtle truncate">{cat.label}</span>
              <span className="font-mono tabular-nums text-ink font-semibold shrink-0">
                {cat.val}
                {isStudioPlus && cat.pctNote && (
                  <span className="text-cyan-accent font-normal ml-1">({cat.pctNote})</span>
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
