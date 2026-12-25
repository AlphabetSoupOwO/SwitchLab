import { useState } from 'react';
import { Database, RefreshCw, Unlock } from 'lucide-react';
import type { ScrapeSourceSummary, SwitchProfile } from '../types/switch';
import { SourceCard } from './SourceCard';
import { SourcePackImporter } from './SourcePackImporter';

interface SourcesScraperViewProps {
  sources: ScrapeSourceSummary[];
  switches: SwitchProfile[];
  rawCount?: number;
  culledCount?: number;
  quarantinedCount?: number;
  snapshotBuiltAt?: string | null;
  syncNotice?: string | null;
  onScrapeSource: (sourceId: string, tier?: 'default' | 'extended') => Promise<void>;
  onImportPack: (manifestUrl: string, switchName: string) => Promise<string | null>;
  onOpenCredits?: () => void;
}

export function SourcesScraperView({
  sources, switches, rawCount, culledCount = 0, quarantinedCount = 0, snapshotBuiltAt, syncNotice, onScrapeSource, onImportPack, onOpenCredits,
}: SourcesScraperViewProps) {
  const [syncingKey, setSyncingKey] = useState<string | null>(null);

  const handleAction = async (key: string, tier?: 'default' | 'extended') => {
    setSyncingKey(key);
    try {
      await onScrapeSource(key, tier);
    } finally {
      setSyncingKey(null);
    }
  };

  const defaultSources = sources.filter((s) => s.tier === 'default');
  const extendedSources = sources.filter((s) => s.tier === 'extended');
  const lockedExtended = extendedSources.filter((s) => !s.unlocked);
  const scrapedCount = switches.filter((s) => s.sourceOrigin !== 'curated').length;
  const formattedBuiltAt = snapshotBuiltAt ? new Date(snapshotBuiltAt).toLocaleString() : null;

  return (
    <div className="space-y-6">
      {syncNotice && (
        <div className="px-4 py-2.5 rounded-xl border border-amber-mid bg-amber-soft/50 text-xs text-amber-tint">
          {syncNotice}
        </div>
      )}

      <section className="bg-surface border border-line rounded-xl p-3.5 sm:p-5 space-y-4 sm:space-y-5 studio-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-line">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-amber-accent shrink-0" />
            <div>
              <h2 className="text-base font-bold text-ink">Default Community Scrapers</h2>
              <p className="text-xs text-muted">
                Pre-built static snapshot served via jsDelivr CDN and cached locally in IndexedDB.
              </p>
              {formattedBuiltAt && (
                <p className="text-[11px] font-mono text-subtle mt-0.5" title={snapshotBuiltAt || undefined}>
                  Snapshot built {formattedBuiltAt}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
            <span className="font-mono text-xs tabular-nums text-muted whitespace-nowrap">
              {quarantinedCount > 0
                ? `${switches.length} active · ${quarantinedCount} quarantined${rawCount ? ` (${rawCount} raw · ${culledCount} merged)` : ''}`
                : `${switches.length} unique${rawCount && rawCount > switches.length ? ` (${rawCount} raw · ${culledCount} merged)` : ` (${scrapedCount} snapshot)`}`}
            </span>
            <button
              type="button"
              disabled={syncingKey !== null}
              onClick={() => handleAction('tier-default', 'default')}
              className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingKey === 'tier-default' ? 'animate-spin' : ''}`} />
              {syncingKey === 'tier-default' ? 'Reloading Snapshot...' : 'Re-Sync Defaults'}
            </button>
          </div>
        </div>

        <p className="text-[11px] text-subtle leading-relaxed px-3 py-2 rounded-lg bg-canvas border border-line-soft">
          <strong className="text-ink-2 font-medium">Rig, Snapshot &amp; DSP Fallback Caveat:</strong> Scraped force CSVs, review scorecards, and audio packs reflect each contributor&apos;s single rig, microphone, desk, case, and tested switch unit — not a controlled laboratory standard across batches. Pre-built <code className="font-mono text-[10px]">public/data/*</code> snapshots may lag newer app wording until rebuilt with <code className="font-mono text-[10px]">--refresh</code>; legacy description phrases are normalized at render time, and raw snapshot <code className="font-mono text-[10px]">curve.linearityR2</code> values may differ from the active linear-tail fit. Entries without analyzed WAV audio fall back to deterministic SwitchLab Physical DSP synthesis.
        </p>

        <div className="grid grid-cols-1 @xl/workspace:grid-cols-2 gap-4">
          {defaultSources.map((src) => (
            <SourceCard
              key={src.id}
              src={src}
              isSyncing={syncingKey === src.id || syncingKey === 'tier-default' || src.status === 'syncing'}
              disabled={syncingKey !== null}
              onScrape={(id) => handleAction(id)}
            />
          ))}
        </div>
      </section>

      <section className="bg-surface border border-line rounded-xl p-3.5 sm:p-5 space-y-4 sm:space-y-5 studio-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-line">
          <div>
            <h2 className="text-base font-bold text-ink">Extended Community Scrapers</h2>
            <p className="text-xs text-muted">
              Optional secondary archives adding 2,000+ community force curves (BluePylons, HaaTa) and filtered WAV/OGG sound packs. Cross-rig variance applies.
            </p>
          </div>

          <button
            type="button"
            disabled={syncingKey !== null}
            onClick={() => handleAction('tier-extended', 'extended')}
            className={`w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              lockedExtended.length > 0
                ? 'bg-cta text-cta-ink hover:opacity-90 shadow-xs'
                : 'border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90'
            }`}
          >
            {syncingKey === 'tier-extended' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Unlock className="w-3.5 h-3.5" />}
            {syncingKey === 'tier-extended'
              ? 'Unlocking Extended...'
              : lockedExtended.length > 0
                ? `Unlock & Sync All (${lockedExtended.length} locked)`
                : 'Re-Sync All Extended'}
          </button>
        </div>

        <div className="grid grid-cols-1 @xl/workspace:grid-cols-2 @4xl/workspace:grid-cols-3 gap-4">
          {extendedSources.map((src) => (
            <SourceCard
              key={src.id}
              src={src}
              isSyncing={syncingKey === src.id || syncingKey === 'tier-extended' || src.status === 'syncing'}
              disabled={syncingKey !== null}
              onScrape={(id) => handleAction(id)}
            />
          ))}
        </div>
      </section>

      <SourcePackImporter onImportPack={onImportPack} />

      {onOpenCredits && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-surface border border-line text-xs text-muted studio-card">
          <span>Non-commercial educational tool · All datasets &amp; sound packs remain attributed to their open-source authors and licenses.</span>
          <button type="button" onClick={onOpenCredits} className="text-amber-accent hover:underline font-medium whitespace-nowrap">
            View Credits &amp; Licenses
          </button>
        </div>
      )}
    </div>
  );
}
