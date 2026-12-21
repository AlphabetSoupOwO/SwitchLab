import type { CostTierSummary } from '../utils/costPredictor';

interface CostTierBadgeProps {
  cost: CostTierSummary;
  prefix?: string;
  showLabel?: boolean;
  title?: string;
}

export function CostTierBadge({ cost, prefix, showLabel = true, title }: CostTierBadgeProps) {
  return (
    <span
      title={title || `${cost.symbols} (${cost.label} cost tier) — heuristic estimate, not a live retail price.`}
      className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums leading-none whitespace-nowrap shrink-0"
    >
      {prefix && <span className="font-sans text-muted">{prefix}</span>}
      <span className={`font-bold tracking-tight ${cost.textClass}`}>{cost.symbols}</span>
      {showLabel && <span className="font-sans text-muted">({cost.label})</span>}
    </span>
  );
}
