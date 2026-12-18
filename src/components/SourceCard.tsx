import { ExternalLink, Lock, RefreshCw } from 'lucide-react';
import type { ScrapeSourceSummary } from '../types/switch';
import { safeExternalHttpUrl } from '../utils/cdnUrl';

interface SourceCardProps {
  src: ScrapeSourceSummary;
  isSyncing: boolean;
  disabled: boolean;
  onScrape: (sourceId: string) => void;
}

export function SourceCard({ src, isSyncing, disabled, onScrape }: SourceCardProps) {
  const isLocked = !src.unlocked || src.status === 'locked';
  const statusText = isSyncing
    ? 'Scraping...'
    : isLocked
      ? 'Locked'
      : src.status === 'synced'
        ? `Synced (${src.itemsCount})`
        : src.status === 'error'
          ? 'Fallback'
          : 'Ready';

  const statusColor = isSyncing
    ? 'text-amber-accent'
    : isLocked
      ? 'text-muted'
      : src.status === 'synced'
        ? 'text-amber-tint'
        : src.status === 'error'
          ? 'text-amber-accent'
          : 'text-subtle';

  return (
    <div className={`flex flex-col justify-between p-4 rounded-xl border space-y-3 ${isLocked ? 'bg-canvas/70 border-line' : 'bg-canvas border-line-strong'}`}>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-muted">{src.category.replace('-', ' ')}</span>
          <span className={`font-mono tabular-nums shrink-0 ${statusColor}`}>{statusText}</span>
        </div>
        <h3 className="text-sm font-semibold text-ink">{src.name}</h3>
        <p className="text-xs font-mono text-amber-accent tabular-nums">{src.qualityNote}</p>
        <p className="text-xs text-muted leading-relaxed">{src.note}</p>
      </div>

      <div className="pt-3 border-t border-line flex items-center justify-between gap-2">
        {safeExternalHttpUrl(src.repoUrl) ? (
          <a href={safeExternalHttpUrl(src.repoUrl)} target="_blank" rel="noopener noreferrer" className="text-xs text-muted hover:text-ink flex items-center gap-1 whitespace-nowrap">
            Repository <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        ) : <span className="text-xs text-subtle">Local Source</span>}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onScrape(src.id)}
          className={`px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 disabled:opacity-45 ${
            isLocked
              ? 'border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90'
              : 'border-line-strong bg-surface text-ink hover:border-amber-mid'
          }`}
        >
          {isSyncing ? <RefreshCw className="w-3 h-3 animate-spin" /> : isLocked ? <Lock className="w-3 h-3" /> : null}
          {isSyncing ? 'Scraping...' : isLocked ? 'Unlock & Scrape' : 'Re-Sync'}
        </button>
      </div>
    </div>
  );
}
