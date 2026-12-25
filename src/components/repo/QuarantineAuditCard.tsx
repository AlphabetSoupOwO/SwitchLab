import { ExternalLink, Play, ShieldAlert } from 'lucide-react';
import type { QuarantineReason } from '../../types/switch';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import type { QuarantineAuditEntry } from '../../utils/switchQuarantine';
import { SwitchGlyph } from '../SwitchGlyph';

const REASON_SUMMARY: Record<QuarantineReason, string> = {
  'source-quarantine': 'Explicitly quarantined by its source registry.',
  'corrupt-audio': 'Audio metadata or signal samples contain corrupt values.',
  'unplayable-audio': 'Provider audio URL is malformed or unplayable.',
  'dead-audio': 'Recording signal is silent or below the dead-audio threshold.',
  'severe-clipping': 'Recording shows severe brickwall clipping.',
  'severe-hiss': 'Recording shows severe broadband hiss or noise-floor failure.',
  'signal-failure': 'Signal decoding or analysis failed for this entry.',
  'inverted-force-travel': 'Force or travel measurements contradict physical ordering.',
  'extreme-force-ratio': 'Force jumps disproportionately relative to class expectations.',
  'multi-signal-anomaly': 'Multiple independent metrics fall far outside class norms.',
};

interface QuarantineAuditCardProps {
  entry: QuarantineAuditEntry;
  onAuditionDsp: () => void;
  onInspect: () => void;
}

export function QuarantineAuditCard({ entry, onAuditionDsp, onInspect }: QuarantineAuditCardProps) {
  const { sw, info, reasonLabel } = entry;
  const sourceLabel = scoreSwitchCandidate(sw).label;
  const isClamped = info.rawAnomalyScore > info.anomalyScore;
  const seenKeys = new Set<string>();
  const uniqueSignals = info.signals.filter((sig) => {
    const key = `${sig.feature}::${sig.detail}`;
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });
  const whyText = uniqueSignals.length > 0 ? REASON_SUMMARY[info.reason] : info.detail;

  return (
    <div className="p-3.5 rounded-xl bg-canvas border border-rose-500/35 border-dashed space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-lg bg-surface border border-line flex items-center justify-center shrink-0">
            <SwitchGlyph sw={sw} size={32} detailed={false} />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold text-ink">{sw.name}</span>
              <span className="text-[11px] font-mono text-rose-300">{reasonLabel}</span>
              <span
                className="text-[11px] font-mono tabular-nums text-muted"
                title={isClamped ? `Raw anomaly points (${info.rawAnomalyScore}) clamped to max score 100.` : undefined}
              >
                score {info.anomalyScore}
                {isClamped ? ` (raw ${info.rawAnomalyScore} · clamped)` : ''}
              </span>
            </div>
            <div className="text-[11px] text-muted flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono">
              <span>{sw.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{sw.type}</span>
              <span aria-hidden="true">·</span>
              <span>{sw.actuationForce}g / {sw.bottomOutForce}g</span>
              <span aria-hidden="true">·</span>
              <span>{sw.preTravel}–{sw.totalTravel}mm</span>
              <span aria-hidden="true">·</span>
              <span>{sourceLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="text-subtle">{sw.id}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-start">
          <button
            type="button"
            onClick={onAuditionDsp}
            className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Play className="w-3 h-3 fill-current" /> Audition (DSP)
          </button>
          <button
            type="button"
            onClick={onInspect}
            className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ExternalLink className="w-3 h-3" /> Inspect
          </button>
        </div>
      </div>

      <div className="rounded-lg bg-surface border border-line-soft px-3 py-2 space-y-1.5">
        <div className="text-xs text-ink-2 leading-relaxed">
          <span className="font-semibold text-rose-300 mr-1.5">Why:</span>
          {whyText}
        </div>
        {uniqueSignals.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {uniqueSignals.map((sig) => (
              <span
                key={`${sig.feature}::${sig.detail}`}
                className="px-2 py-0.5 rounded bg-canvas border border-line text-[10.5px] font-mono text-muted"
              >
                {sig.detail} (+{sig.points})
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
