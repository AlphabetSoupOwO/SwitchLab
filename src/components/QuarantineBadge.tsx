import { ShieldAlert } from 'lucide-react';
import type { QuarantineReason } from '../types/switch';
import { QUARANTINE_REASON, QUARANTINE_REASON_LABELS } from '../utils/switchQuarantine';

interface QuarantineBadgeProps {
  /** Render only the subtle red shield icon (default true) or include minimal short text. */
  iconOnly?: boolean;
  /** Optional count rendered beside the icon (e.g., toolbar indicator). */
  count?: number;
  compact?: boolean;
  sourceLabel?: string;
  reason?: QuarantineReason;
  detail?: string;
  score?: number;
  className?: string;
}

export function QuarantineBadge({
  iconOnly = true,
  count,
  compact = false,
  sourceLabel,
  reason,
  detail,
  score,
  className = '',
}: QuarantineBadgeProps) {
  const parts = [
    reason ? `Quarantined · ${QUARANTINE_REASON_LABELS[reason]}` : 'Quarantined',
    typeof score === 'number' && score < 100 ? `(score ${score})` : '',
    detail && (!reason || detail !== QUARANTINE_REASON_LABELS[reason]) ? detail : QUARANTINE_REASON,
    sourceLabel ? `Source: ${sourceLabel}.` : '',
  ].filter(Boolean);
  const title = parts.join(' ');
  const label = compact ? 'DSP-first' : 'Quarantined';

  if (count !== undefined) {
    return (
      <span
        title={title}
        aria-label={title}
        className={`inline-flex items-center gap-1 text-rose-400/90 font-mono text-[11px] tabular-nums leading-none whitespace-nowrap ${className}`}
      >
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{count}</span>
      </span>
    );
  }

  if (iconOnly) {
    return (
      <span
        title={title}
        aria-label={title}
        className={`inline-flex items-center justify-center text-rose-400/90 shrink-0 ${className}`}
      >
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      </span>
    );
  }

  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 text-rose-400/90 font-mono text-[10px] font-medium leading-tight whitespace-nowrap min-w-0 max-w-full ${className}`}
    >
      <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  );
}
