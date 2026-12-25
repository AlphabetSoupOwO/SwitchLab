import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, GitCompare, Layers, Search, SearchCheck, X } from 'lucide-react';
import { useModalA11y } from '../../hooks/useModalA11y';
import type { SwitchProfile } from '../../types/switch';
import type { DuplicateClusterInfo } from '../../utils/switchDeduplicator';
import { findNearDuplicatePairs } from '../../utils/switchNearDuplicates';

interface AdvancedDuplicateAuditModalProps {
  open: boolean;
  initialQuery?: string;
  clusters: DuplicateClusterInfo[];
  culledSwitches: SwitchProfile[];
  rawCount: number;
  culledCount: number;
  onSelectSwitch: (id: string) => void;
  onComparePair?: (aId: string, bId: string) => void;
  onClose: () => void;
}

export function AdvancedDuplicateAuditModal({
  open, initialQuery = '', clusters, culledSwitches, rawCount, culledCount, onSelectSwitch, onComparePair, onClose,
}: AdvancedDuplicateAuditModalProps) {
  const [tab, setTab] = useState<'clusters' | 'near'>('clusters');
  const [query, setQuery] = useState(initialQuery);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setQuery(initialQuery);
  }, [open, initialQuery]);

  useModalA11y(open, onClose, dialogRef);

  const nearPairs = useMemo(
    () => (open && tab === 'near' ? findNearDuplicatePairs(culledSwitches, 80) : []),
    [open, tab, culledSwitches]
  );

  const q = query.trim().toLowerCase();
  const filteredClusters = useMemo(() => {
    if (!q) return clusters;
    return clusters.filter(
      (c) =>
        c.winnerName.toLowerCase().includes(q) ||
        c.winnerScraper.label.toLowerCase().includes(q) ||
        c.culled.some((d) => d.rawName.toLowerCase().includes(q) || d.scraper.label.toLowerCase().includes(q))
    );
  }, [clusters, q]);

  const filteredNear = useMemo(() => {
    if (!q) return nearPairs;
    return nearPairs.filter((p) => p.a.name.toLowerCase().includes(q) || p.b.name.toLowerCase().includes(q));
  }, [nearPairs, q]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 isolate bg-black/68 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog" aria-modal="true" aria-label="Advanced Duplicate Audit" onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[86dvh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden studio-float-shadow min-w-0 focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-line bg-canvas">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-ink flex items-center gap-2">
              <SearchCheck className="w-4 h-4 text-amber-accent shrink-0" />
              Advanced Duplicate Culler &amp; Audit
            </h3>
            <p className="text-xs text-muted mt-0.5">
              {culledCount} obvious duplicates merged across {clusters.length} clusters ({culledSwitches.length} unique from {rawCount} raw entries).
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close duplicate audit" className="min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 rounded-lg text-muted hover:text-ink">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 pt-3 pb-2.5 border-b border-line-soft flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div role="tablist" aria-label="Duplicate audit views" className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-canvas border border-line self-start max-w-full">
            <button
              type="button" role="tab" aria-selected={tab === 'clusters'} onClick={() => setTab('clusters')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors ${tab === 'clusters' ? 'bg-amber-soft text-amber-tint border border-amber-mid' : 'text-muted hover:text-ink'}`}
            >
              <Layers className="w-3.5 h-3.5" /> Culled Clusters ({clusters.length})
            </button>
            <button
              type="button" role="tab" aria-selected={tab === 'near'} onClick={() => setTab('near')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors ${tab === 'near' ? 'bg-amber-soft text-amber-tint border border-amber-mid' : 'text-muted hover:text-ink'}`}
            >
              <SearchCheck className="w-3.5 h-3.5" /> Check Near-Duplicates
            </button>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-subtle absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter switch or scraper..."
              className="w-full pl-8 pr-8 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear filter" className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-subtle hover:text-ink">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5 space-y-3">
          {tab === 'clusters' ? (
            filteredClusters.length === 0 ? (
              <p className="text-xs text-muted text-center py-8">No merged duplicate clusters match this filter.</p>
            ) : (
              filteredClusters.map((c) => (
                <div key={c.canonicalKey} className="p-3.5 rounded-xl bg-canvas border border-line space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-amber-accent shrink-0" />
                        <span className="text-sm font-semibold text-ink">{c.winnerName}</span>
                        <span className="text-[11px] font-mono text-amber-tint">Best: {c.winnerScraper.label} ({c.winnerScraper.score})</span>
                      </div>
                      {c.winnerScraper.reasons.length > 0 && (
                        <div className="text-[11px] text-muted mt-0.5 pl-6">{c.winnerScraper.reasons.join(' · ')}</div>
                      )}
                      {c.variantSummary.length > 0 && (
                        <div className="text-[11px] font-mono text-amber-tint mt-0.5 pl-6 leading-snug">
                          Preserved variants: {c.variantSummary.join(' · ')}
                        </div>
                      )}
                    </div>
                    <button
                      type="button" onClick={() => { onSelectSwitch(c.winnerId); onClose(); }}
                      className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 whitespace-nowrap shrink-0 self-start"
                    >
                      Inspect Winner
                    </button>
                  </div>

                  <div className="pl-3 sm:pl-5 space-y-1.5">
                    {c.culled.map((d) => (
                      <div key={`${d.rawId}-${d.origin}`} className="text-[11px] py-1.5 px-2.5 rounded-lg bg-surface border border-line-soft space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-ink-2 font-medium">{d.rawName}</span>
                            <span className="text-subtle font-mono ml-2">({d.rawId})</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 font-mono text-muted">
                            <span>{d.scraper.label} ({d.scraper.score})</span>
                            {d.inheritedAssets.length > 0 && (
                              <span className="text-amber-tint">+{d.inheritedAssets.join(', ')}</span>
                            )}
                          </div>
                        </div>
                        {d.preservedSpecs.length > 0 && (
                          <div className="font-mono text-[10.5px] text-amber-tint">
                            Kept specs: {d.preservedSpecs.join(' · ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )
          ) : filteredNear.length === 0 ? (
            <p className="text-xs text-muted text-center py-8">No near-duplicate candidates found above 72% token similarity.</p>
          ) : (
            filteredNear.map((p) => (
              <div key={`${p.a.id}-${p.b.id}`} className="p-3 rounded-xl bg-canvas border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-amber-accent">{p.similarityPct}% match</span>
                    <span className="text-ink font-medium">{p.a.name}</span>
                    <span className="text-subtle">vs</span>
                    <span className="text-ink font-medium">{p.b.name}</span>
                  </div>
                  <div className="text-[11px] text-muted font-mono">
                    {p.differenceSummary} · Scrapers: {p.aScraper} vs {p.bScraper}
                  </div>
                </div>
                {onComparePair && (
                  <button
                    type="button" onClick={() => { onComparePair(p.a.id, p.b.id); onClose(); }}
                    className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <GitCompare className="w-3 h-3" /> Compare A vs B
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
