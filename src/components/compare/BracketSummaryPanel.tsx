import { useState } from 'react';
import { ArrowRight, Check, Copy, Download, RotateCcw, Trophy, Undo2, Zap } from 'lucide-react';
import type { BracketState, BracketSummary } from '../../types/bracket';
import type { SwitchProfile } from '../../types/switch';
import { formatBracketExportText } from '../../utils/bracketEngine';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import { estimateSwitchDba } from '../../utils/switchDescription';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';

interface BracketSummaryPanelProps {
  state: BracketState;
  summary: BracketSummary;
  switchMap: Map<string, SwitchProfile>;
  showCostPredictor?: boolean;
  sourceMode?: 'common-scraped' | 'dsp-fallback' | 'mixed';
  sourceProviderName?: string;
  onLoadWinnerToSlotA: (switchId: string) => void;
  onViewWinnersInRepo?: () => void;
  onUndoLastPick: () => void;
  onNewBracket: () => void;
}

export function BracketSummaryPanel({
  state, summary, switchMap, showCostPredictor = false, sourceMode, sourceProviderName, onLoadWinnerToSlotA, onViewWinnersInRepo, onUndoLastPick, onNewBracket,
}: BracketSummaryPanelProps) {
  const [copied, setCopied] = useState(false);
  const cMap = new Map(state.contenders.map((c) => [c.entryId, c]));
  const swOf = (entryId: string) => switchMap.get(cMap.get(entryId)?.switchId || '');
  const winner = swOf(summary.winnerId);
  const runnerUp = swOf(summary.runnerUpId);

  const exportText = formatBracketExportText(state, summary, switchMap, sourceMode, sourceProviderName);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      size: state.size,
      blindMode: state.blindMode,
      modPolicy: state.modPolicy,
      winner: winner ? { id: winner.id, name: winner.name, brand: winner.brand } : null,
      runnerUp: runnerUp ? { id: runnerUp.id, name: runnerUp.name, brand: runnerUp.brand } : null,
      upsets: summary.upsets.map((u) => ({
        round: u.roundLabel,
        winner: swOf(u.winnerId)?.name,
        loser: swOf(u.loserId)?.name,
        reason: u.reason,
      })),
      textSummary: exportText,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `switchlab-shootout-${state.size}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="bg-surface border border-amber-mid rounded-xl p-4 sm:p-6 space-y-5 studio-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line-soft">
        <div className="space-y-0.5">
          <div className="text-xs font-mono font-semibold text-amber-accent flex items-center gap-1.5 flex-wrap">
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>
              Shootout Complete · {summary.totalMatches} Matches
              {summary.totalByes > 0 ? ` · ${summary.totalByes} Byes` : ''}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-ink">
            Champion: {winner?.name || 'Winner'}
          </h2>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted">
            <ProvenanceBadge
              kind={sourceMode === 'mixed' ? 'mixed' : sourceMode === 'common-scraped' ? 'measured' : 'modeled'}
              label={
                sourceMode === 'mixed'
                  ? 'Mixed Rigs'
                  : sourceMode === 'common-scraped'
                    ? `Matched · ${sourceProviderName || 'Scraped'}`
                    : 'Modeled · DSP Fallback'
              }
              title={
                sourceMode === 'mixed'
                  ? 'Bracket contenders used mixed recording rigs (different mic/desk/case setups or DSP fallback).'
                  : sourceMode === 'common-scraped'
                    ? 'Matched single-rig scraped source (non-lab; unit variance applies).'
                    : 'No common scraped rig across bracket — SwitchLab Physical DSP simulated contenders for fairness.'
              }
              showIcon={false}
            />
            <span>Shown dBA, ratings, and cost tiers are modeled estimates — not lab measurements.</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onUndoLastPick}
            className="px-2.5 py-2 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-accent flex items-center gap-1.5"
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo Final
          </button>
          <button
            type="button"
            onClick={onNewBracket}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-accent flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New Bracket
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {winner && (
          <div className="p-4 rounded-xl border border-amber-mid bg-amber-soft/50 space-y-2">
            <div className="text-[11px] font-mono font-bold text-amber-tint">1ST PLACE · WINNER</div>
            <div className="flex items-start gap-3">
              <div className="p-1.5 rounded-lg bg-surface border border-line shrink-0">
                <SwitchGlyph sw={winner} size={42} detailed />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-ink break-words">{winner.name}</div>
                <div className="text-xs text-muted capitalize">{winner.brand} · {winner.type} · {winner.soundProfile}</div>
                <div className="text-[11px] font-mono text-ink-2 mt-1" title="dBA, rating, and cost tier are modeled SwitchLab estimates — not lab measurements or live retail prices.">
                  {winner.bottomOutForce}gf · ~{estimateSwitchDba(winner)} dBA est. · {winner.ratings?.overall ?? 0}/100 est.
                  {showCostPredictor && ` · ${estimateSwitchCostTier(winner).symbols} est.`}
                </div>
              </div>
            </div>
          </div>
        )}

        {runnerUp && (
          <div className="p-4 rounded-xl border border-line bg-canvas space-y-2">
            <div className="text-[11px] font-mono font-semibold text-muted">2ND PLACE · RUNNER-UP</div>
            <div className="flex items-start gap-3">
              <div className="p-1.5 rounded-lg bg-surface border border-line shrink-0">
                <SwitchGlyph sw={runnerUp} size={42} detailed />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-ink break-words">{runnerUp.name}</div>
                <div className="text-xs text-muted capitalize">{runnerUp.brand} · {runnerUp.type} · {runnerUp.soundProfile}</div>
                <div className="text-[11px] font-mono text-ink-2 mt-1" title="dBA, rating, and cost tier are modeled SwitchLab estimates — not lab measurements or live retail prices.">
                  {runnerUp.bottomOutForce}gf · ~{estimateSwitchDba(runnerUp)} dBA est. · {runnerUp.ratings?.overall ?? 0}/100 est.
                  {showCostPredictor && ` · ${estimateSwitchCostTier(runnerUp).symbols} est.`}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-2">
        <div className="text-xs font-bold text-ink flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-accent" />
          Tier &amp; Rating Upsets ({summary.upsets.length})
        </div>
        {summary.upsets.length === 0 ? (
          <p className="text-xs text-muted">No major rating (&gt;=3 pts) or cost-tier (&gt;=2 tiers) upsets occurred in this bracket.</p>
        ) : (
          <ul className="space-y-1.5">
            {summary.upsets.map((u) => (
              <li key={u.matchId} className="text-xs text-ink-2 leading-snug">
                <span className="font-mono text-amber-accent">[{u.roundLabel}]</span>{' '}
                <strong>{swOf(u.winnerId)?.name}</strong> ({u.winnerRating}/100, {u.winnerTier}) defeated{' '}
                <span>{swOf(u.loserId)?.name}</span> ({u.loserRating}/100, {u.loserTier})
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {winner && (
          <button
            type="button"
            onClick={() => onLoadWinnerToSlotA(winner.id)}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5"
          >
            Load Winner into Slot A
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
        {onViewWinnersInRepo && (
          <button
            type="button"
            onClick={onViewWinnersInRepo}
            className="w-full sm:w-auto px-3.5 py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center justify-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5" />
            View Winners in Repository
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="px-3 py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1.5"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied Recap' : 'Copy Recap'}
        </button>
        <button
          type="button"
          onClick={handleDownloadJson}
          className="px-3 py-2 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-accent flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export JSON
        </button>
      </div>
    </section>
  );
}
