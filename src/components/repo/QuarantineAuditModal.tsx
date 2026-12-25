import { useMemo, useRef, useState } from 'react';
import { Search, ShieldAlert, X } from 'lucide-react';
import { useModalA11y } from '../../hooks/useModalA11y';
import type { QuarantineReason, SwitchProfile } from '../../types/switch';
import {
  QUARANTINE_REASON_LABELS,
  QUARANTINE_REASON_ORDER,
  type QuarantineAuditEntry,
} from '../../utils/switchQuarantine';
import { QuarantineAuditCard } from './QuarantineAuditCard';

interface QuarantineAuditModalProps {
  open: boolean;
  entries: QuarantineAuditEntry[];
  totalPoolCount: number;
  includeQuarantined: boolean;
  onToggleIncludeQuarantined: () => void;
  onAuditionDsp: (sw: SwitchProfile) => void;
  onInspectSwitch: (sw: SwitchProfile) => void;
  onClose: () => void;
}

export function QuarantineAuditModal({
  open,
  entries,
  totalPoolCount,
  includeQuarantined,
  onToggleIncludeQuarantined,
  onAuditionDsp,
  onInspectSwitch,
  onClose,
}: QuarantineAuditModalProps) {
  const [selectedReason, setSelectedReason] = useState<QuarantineReason | 'all'>('all');
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalA11y(open, onClose, dialogRef);

  const reasonCounts = useMemo(() => {
    const counts = new Map<QuarantineReason, number>();
    for (const entry of entries) {
      counts.set(entry.info.reason, (counts.get(entry.info.reason) ?? 0) + 1);
    }
    return QUARANTINE_REASON_ORDER
      .filter((r) => (counts.get(r) ?? 0) > 0)
      .map((reason) => ({ reason, label: QUARANTINE_REASON_LABELS[reason], count: counts.get(reason) ?? 0 }));
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (selectedReason !== 'all' && entry.info.reason !== selectedReason) return false;
      if (!q) return true;
      return (
        entry.sw.name.toLowerCase().includes(q) ||
        entry.sw.id.toLowerCase().includes(q) ||
        entry.sw.brand.toLowerCase().includes(q) ||
        entry.reasonLabel.toLowerCase().includes(q) ||
        entry.info.detail.toLowerCase().includes(q)
      );
    });
  }, [entries, selectedReason, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 isolate bg-black/68 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Quarantine Audit"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[86dvh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden studio-float-shadow min-w-0 focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-line bg-canvas">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-ink flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              Quarantine Audit ({entries.length})
            </h3>
            <p className="text-[11px] font-mono text-ink-3 mt-0.5 tabular-nums">
              {entries.length.toLocaleString()} flagged across {totalPoolCount.toLocaleString()} total entries in current catalog view.
            </p>
            <p className="text-xs text-muted mt-0.5 leading-snug">
              Flagged only for audio dealbreakers or severe physical/cross-signal anomalies. Compare Lab uses DSP-first playback unless DSP is rejected under Same Source.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quarantine audit"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 rounded-lg text-muted hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 pt-3 pb-2.5 border-b border-line-soft flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedReason('all')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap ${
                selectedReason === 'all'
                  ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                  : 'bg-canvas border-line text-muted hover:text-ink'
              }`}
            >
              All ({entries.length})
            </button>
            {reasonCounts.map((rc) => (
              <button
                key={rc.reason}
                type="button"
                onClick={() => setSelectedReason(rc.reason)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap ${
                  selectedReason === rc.reason
                    ? 'bg-rose-500/15 border-rose-500/50 text-rose-300'
                    : 'bg-canvas border-line text-muted hover:text-ink'
                }`}
              >
                {rc.label} ({rc.count})
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-subtle absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter switch or reason..."
              className="w-full pl-8 pr-8 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-subtle hover:text-ink"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5 space-y-3">
          {filtered.length === 0 ? (
            <p className="text-xs text-muted text-center py-8">
              {entries.length === 0
                ? 'No switches in this catalog view are currently quarantined.'
                : 'No quarantined switches match the current filter.'}
            </p>
          ) : (
            filtered.map((entry) => (
              <QuarantineAuditCard
                key={`${entry.sw.id}-${entry.sw.sourceOrigin ?? 'default'}`}
                entry={entry}
                onAuditionDsp={() => onAuditionDsp(entry.sw)}
                onInspect={() => {
                  onInspectSwitch(entry.sw);
                  onClose();
                }}
              />
            ))
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-line bg-canvas flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            aria-pressed={includeQuarantined}
            onClick={onToggleIncludeQuarantined}
            className={`px-3 py-1.5 rounded-lg border inline-flex items-center gap-1.5 whitespace-nowrap ${
              includeQuarantined
                ? 'bg-rose-500/15 border-rose-500/50 text-rose-300 font-semibold'
                : 'border-line bg-surface text-muted hover:text-ink hover:border-rose-500/40'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
            <span>{includeQuarantined ? 'Included in Repository' : 'Include in Repository'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-accent font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
