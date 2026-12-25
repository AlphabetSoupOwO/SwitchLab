import { useMemo, useState } from 'react';
import { CheckCircle2, Layers, SearchCheck } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import type { DuplicateClusterInfo } from '../../utils/switchDeduplicator';
import { findNearDuplicatesForSwitch } from '../../utils/switchNearDuplicates';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';

interface AdvancedSwitchDuplicateCardProps {
  sw: SwitchProfile;
  allSwitches: SwitchProfile[];
  cluster?: DuplicateClusterInfo;
  onSelectSwitch?: (id: string) => void;
}

export function AdvancedSwitchDuplicateCard({ sw, allSwitches, cluster, onSelectSwitch }: AdvancedSwitchDuplicateCardProps) {
  const [checkNear, setCheckNear] = useState(false);
  const bestScraper = useMemo(() => scoreSwitchCandidate(sw), [sw]);
  const nearMatches = useMemo(
    () => (checkNear ? findNearDuplicatesForSwitch(sw, allSwitches, 5) : []),
    [checkNear, sw, allSwitches]
  );

  return (
    <div className="p-3 rounded-xl bg-canvas border border-line space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          <span className="font-semibold text-ink">Duplicate Culler &amp; Scraper Ranking</span>
          <span className="font-mono text-[11px] text-amber-tint">
            Best: {bestScraper.label} ({bestScraper.score})
          </span>
        </div>

        <button
          type="button"
          onClick={() => setCheckNear((p) => !p)}
          className="px-2.5 py-1 rounded-lg border border-amber-mid bg-amber-soft text-[11px] font-medium text-amber-tint hover:opacity-90 flex items-center gap-1 whitespace-nowrap transition-colors"
        >
          <SearchCheck className="w-3 h-3 text-amber-accent" />
          {checkNear ? 'Hide Near-Duplicate Check' : 'Check Near-Duplicates'}
        </button>
      </div>

      {cluster && cluster.culled.length > 0 ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
            <span>
              Culled <strong className="text-ink font-mono">{cluster.culled.length}</strong> duplicate record{cluster.culled.length > 1 ? 's' : ''} into this card.
            </span>
            {cluster.variantSummary.length > 0 && (
              <span className="font-mono text-amber-tint">
                Preserved: {cluster.variantSummary.join(' · ')}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {cluster.culled.map((d) => (
              <div key={`${d.rawId}-${d.origin}`} className="px-2.5 py-2 rounded-lg bg-surface border border-line-soft text-[11px] space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-ink-2 font-medium">{d.rawName}</span>
                  <span className="font-mono text-muted">
                    {d.scraper.label} ({d.scraper.score})
                  </span>
                </div>
                {(d.preservedSpecs.length > 0 || d.inheritedAssets.length > 0) && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px]">
                    {d.preservedSpecs.length > 0 && (
                      <span className="text-amber-tint">Kept: {d.preservedSpecs.join(', ')}</span>
                    )}
                    {d.inheritedAssets.length > 0 && (
                      <span className="text-muted">+{d.inheritedAssets.join(', ')}</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          <CheckCircle2 className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          No obvious duplicate records found across active scrapers for this switch.
        </div>
      )}

      {checkNear && (
        <div className="pt-2 border-t border-line-soft space-y-1.5">
          <div className="text-[11px] font-medium text-ink-3">Potential Near-Duplicates / Distinct Variants in Catalog</div>
          {nearMatches.length === 0 ? (
            <div className="text-[11px] text-muted">No close variants above 62% name token overlap found.</div>
          ) : (
            <div className="space-y-1">
              {nearMatches.map((m) => (
                <div key={m.b.id} className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-surface border border-line-soft text-[11px]">
                  <div className="min-w-0">
                    <span className="font-mono text-amber-accent mr-1.5">{m.similarityPct}%</span>
                    <span className="text-ink font-medium">{m.b.name}</span>
                    <span className="text-muted ml-1.5 font-mono">({m.bScraper} · {m.differenceSummary})</span>
                  </div>
                  {onSelectSwitch && (
                    <button type="button" onClick={() => onSelectSwitch(m.b.id)} className="text-amber-tint hover:underline font-medium shrink-0">
                      Open
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
