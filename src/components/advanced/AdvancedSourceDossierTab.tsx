import { useState } from 'react';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import { safeExternalHttpUrl } from '../../utils/cdnUrl';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import type { DuplicateClusterInfo } from '../../utils/switchDeduplicator';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { formatLubeOptionsLabel, formatMountPinsLabel } from '../../utils/switchVariants';
import { CostTierBadge } from '../CostTierBadge';
import { AdvancedSwitchDuplicateCard } from './AdvancedSwitchDuplicateCard';

interface AdvancedSourceDossierTabProps {
  sw: SwitchProfile;
  allSwitches?: SwitchProfile[];
  cluster?: DuplicateClusterInfo;
  showCostPredictor?: boolean;
  onSelectSwitch?: (id: string) => void;
}

export function AdvancedSourceDossierTab({ sw, allSwitches = [], cluster, showCostPredictor = false, onSelectSwitch }: AdvancedSourceDossierTabProps) {
  const [copied, setCopied] = useState(false);
  const meta = sw.scrapedMetadata;
  const rawEntries = Object.entries(meta?.rawSpecFields || {});
  const scorecard = meta?.scorecardBreakdown || [];
  const pack = meta?.audioPackAssets;
  const intel = deriveSwitchIntelligence(sw);
  const costTier = showCostPredictor ? estimateSwitchCostTier(sw) : null;

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(sw, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore clipboard failure */ }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(sw, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sw.id}-dossier.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line text-xs">
        <div className="flex flex-wrap items-center gap-2 font-mono text-muted">
          <span>ID: <strong className="text-ink">{sw.id}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Origin: <strong className="text-amber-tint">{sw.sourceOrigin}</strong></span>
          {meta?.csvSourceFormat && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Curve:{' '}
                <strong className="text-amber-accent">
                  {sw.sourceOrigin === 'curated' && meta.csvSourceFormat === 'csv-measured'
                    ? `parametric (${sw.forceCurve.length} pts; raw CSV ref ${meta.csvPointCount ?? '?'} pts)`
                    : `${meta.csvSourceFormat}${meta.csvPointCount ? ` (${meta.csvPointCount} pts)` : ''}`}
                </strong>
              </span>
            </>
          )}
          {costTier && (
            <>
              <span aria-hidden="true">·</span>
              <CostTierBadge cost={costTier} prefix="Est. Cost:" />
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={copyJson} className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-line-strong bg-canvas text-ink-3 hover:border-amber-mid flex items-center gap-1 transition-colors">
            {copied ? <Check className="w-3 h-3 text-amber-accent" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied JSON' : 'Copy Full JSON'}
          </button>
          <button type="button" onClick={downloadJson} className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1 transition-colors">
            <Download className="w-3 h-3" /> Export JSON
          </button>
        </div>
      </div>

      <div className="p-2.5 rounded-lg bg-canvas border border-line-soft flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
        <span className="text-ink-2">
          Autonomous Derivation Audit: <strong className="text-amber-accent">{intel.confidencePct}% Evidence Confidence</strong>
        </span>
        <span className="text-muted">
          Signals: {intel.evidenceSignals.join(' · ')}
        </span>
      </div>

      <AdvancedSwitchDuplicateCard sw={sw} allSwitches={allSwitches} cluster={cluster} onSelectSwitch={onSelectSwitch} />

      {scorecard.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-ink">Scraped Review Scorecard Breakdown ({scorecard.length} metrics)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {scorecard.map((item) => {
              const max = item.max || (item.value <= 10 ? 10 : 100);
              const pct = Math.min(100, Math.round((item.value / max) * 100));
              return (
                <div key={item.metric} className="p-2.5 rounded-lg bg-canvas border border-line space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                    <span className="text-ink-3 leading-snug">{item.metric}</span>
                    <span className="text-amber-accent font-semibold shrink-0">{item.value} / {max}</span>
                  </div>
                  <div className="h-1.5 rounded-sm bg-surface overflow-hidden">
                    <div className="h-full bg-cta" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pack && (
        <div className="p-3 rounded-lg bg-canvas border border-line space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-ink">Scraped Sound Pack Manifest: {pack.packName}</span>
            <span className="font-mono text-[11px] text-amber-tint tabular-nums">
              {pack.totalFiles} files · {pack.formatSummary}{pack.configKeysCount ? ` · ${pack.configKeysCount} key mappings` : ''}
            </span>
          </div>
          <div className="font-mono text-[11px] text-muted break-words line-clamp-2">
            Assets: {pack.sampleFilenames.join(', ')}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 space-y-2">
          <div className="text-xs font-medium text-ink">
            {rawEntries.length > 0 ? `Raw Scraped Attributes (${rawEntries.length} fields)` : 'Normalized Hardware Spec Record'}
          </div>
          <div className="max-h-52 overflow-y-auto bg-canvas border border-line rounded divide-y divide-line-soft text-[11px] font-mono">
            {(rawEntries.length > 0
              ? rawEntries
              : [
                  ['brand', sw.brand],
                  ['type', sw.type],
                  ['actuationForce', `${sw.actuationForce} gf`],
                  ['bottomOutForce', `${sw.bottomOutForce} gf`],
                  ['preTravel', `${sw.preTravel} mm`],
                  ['totalTravel', `${sw.totalTravel} mm`],
                  ['stemMaterial', sw.stemMaterial],
                  ['topHousing', sw.topHousing],
                  ['bottomHousing', sw.bottomHousing],
                  ['springSpec', sw.springSpec],
                  ['factoryLubed', formatLubeOptionsLabel(sw)],
                  ['mountPins', formatMountPinsLabel(sw)],
                ]
            ).map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-3 px-2.5 py-1.5">
                <span className="text-muted shrink-0">
                  {k === 'curve.linearityR2' ? `${k} (raw snapshot)` : k}
                </span>
                <span className="text-ink text-right break-words max-w-[62%] line-clamp-2" title={String(v)}>{String(v)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-2">
          <div className="text-xs font-medium text-ink">Source Repositories &amp; Sample Providers ({sw.providers.length})</div>
          <div className="max-h-52 overflow-y-auto space-y-2">
            {sw.providers.map((p) => (
              <div key={`${p.providerId}-${p.sourceUrl}`} className="p-2.5 rounded bg-canvas border border-line text-[11px] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{p.providerName}</span>
                  {safeExternalHttpUrl(p.sourceUrl) && (
                    <a href={safeExternalHttpUrl(p.sourceUrl)} target="_blank" rel="noopener noreferrer" className="text-amber-tint hover:underline flex items-center gap-1 shrink-0">
                      Source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="text-muted">{p.micSetup}</div>
                <div className="font-mono text-subtle flex flex-wrap items-center justify-between gap-2">
                  <span className="break-words">{p.boardContext}</span>
                  <span className="shrink-0">{p.scrapedAt.slice(0, 10)}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-subtle leading-snug">
            Scraped recordings and CSVs reflect a single contributor&apos;s mic, desk, case, and switch unit — not a controlled lab standard.
          </p>
        </div>
      </div>
    </div>
  );
}
