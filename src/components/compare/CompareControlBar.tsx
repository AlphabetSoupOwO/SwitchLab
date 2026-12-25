import { AlertTriangle, ArrowLeftRight, CheckCircle2, Cpu, EyeOff, HelpCircle, Link2, Link2Off, Plus, Square } from 'lucide-react';
import type { ProviderSample } from '../../types/switch';
import type { SameSourceResolution, SourceParitySummary } from '../../utils/compareSlots';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { RandomMixControl } from '../RandomMixControl';

interface CompareControlBarProps {
  slotCount: number;
  maxSlots: number;
  lockSameProvider: boolean;
  blindMode: boolean;
  isAllSameSource: boolean;
  hasSameSwitchVariants: boolean;
  isSequencing: boolean;
  matchingCount: number;
  providerA?: ProviderSample;
  sourcePlan?: SameSourceResolution | null;
  sourceParity?: SourceParitySummary | null;
  onAddSlot: () => void;
  onRandomMix: (count: number) => void;
  onToggleLockSameProvider: () => void;
  onRejectDspFallback?: () => void;
  onAllowDspFallback?: () => void;
  onToggleBlindMode: () => void;
  onPlaySequence: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function CompareControlBar({
  slotCount, maxSlots, lockSameProvider, blindMode, isAllSameSource, hasSameSwitchVariants,
  isSequencing, matchingCount, providerA, sourcePlan, sourceParity, onAddSlot, onRandomMix, onToggleLockSameProvider,
  onRejectDspFallback, onAllowDspFallback, onToggleBlindMode, onPlaySequence, onOpenVisualGuide,
}: CompareControlBarProps) {
  const isDspFallback = Boolean(lockSameProvider && sourcePlan?.mode === 'dsp-fallback');
  const isQuarantinedDspOverride = Boolean(isDspFallback && sourcePlan?.mode === 'dsp-fallback' && sourcePlan.reason === 'quarantined-override');
  const isDspRejected = Boolean(lockSameProvider && sourcePlan?.mode === 'mixed' && sourcePlan.reason === 'dsp-rejected');
  const isDspUnavailable = Boolean(lockSameProvider && sourcePlan?.mode === 'mixed' && sourcePlan.reason === 'dsp-unavailable');
  const parityMatched = sourceParity ? sourceParity.isExactMatch : isAllSameSource;
  const isSpecOrDspBanner = isDspFallback || Boolean(sourceParity?.isAllDspPlayback);
  return (
    <section className="bg-surface border border-line rounded-xl p-3 sm:p-3.5 space-y-2.5 studio-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-ink">Compare Lab ({slotCount}/{maxSlots})</h2>
          <p className="text-[11px] sm:text-xs text-muted">
            <span className="hidden md:inline">Press <span className="font-mono text-ink-2">1–{slotCount}</span> to audition slots side-by-side.</span>
            <span className="md:hidden">Tap Play on any slot or Hear All below.</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto min-w-0 max-w-full">
          {!blindMode && slotCount < maxSlots && (
            <button
              type="button" onClick={onAddSlot}
              className="flex-1 min-[520px]:flex-none h-9 sm:h-8 px-2.5 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:text-ink hover:border-line-strong flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" /> Add ({slotCount}/{maxSlots})
            </button>
          )}
          <RandomMixControl onRandomize={onRandomMix} label="Random Mix" />
          <button
            type="button" aria-pressed={lockSameProvider} onClick={onToggleLockSameProvider}
            className={`flex-1 min-[520px]:flex-none h-9 sm:h-8 px-2.5 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              lockSameProvider
                ? 'border-line-strong bg-surface-active text-ink font-semibold'
                : 'border-line bg-canvas text-muted hover:text-ink hover:border-line-strong'
            }`}
          >
            {lockSameProvider ? <Link2 className="w-3.5 h-3.5 shrink-0 text-amber-tint" /> : <Link2Off className="w-3.5 h-3.5 shrink-0" />}
            <span>{lockSameProvider ? 'Same Source' : 'Any Source'}</span>
          </button>
          <button
            type="button" aria-pressed={blindMode} onClick={onToggleBlindMode}
            className={`flex-1 min-[520px]:flex-none h-9 sm:h-8 px-2.5 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              blindMode
                ? 'border-line-strong bg-surface-active text-ink font-semibold'
                : 'border-line bg-canvas text-muted hover:text-ink hover:border-line-strong'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" /> {blindMode ? 'Exit Blind' : 'Blind Test'}
          </button>
          <button
            type="button" onClick={onPlaySequence}
            className="w-full min-[520px]:w-auto h-9 sm:h-8 px-3.5 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {isSequencing ? <Square className="w-3 h-3 shrink-0" fill="currentColor" /> : <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />}
            {isSequencing ? 'Stop' : slotCount === 2 ? (blindMode ? 'Alternate 1 → 2' : 'Alternate A → B') : `Hear All (${slotCount})`}
          </button>
        </div>
      </div>

      <div className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-line-soft bg-canvas text-[11px] flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-ink-3">
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          {isDspFallback || sourceParity?.kind === 'all-dsp' ? (
            <Cpu className="w-3.5 h-3.5 text-amber-tint shrink-0 mt-0.5 sm:mt-0" />
          ) : parityMatched ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : isSpecOrDspBanner ? (
            <Cpu className="w-3.5 h-3.5 text-amber-tint shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-tint shrink-0 mt-0.5 sm:mt-0" />
          )}
          <span className="leading-snug min-w-0">
            {hasSameSwitchVariants ? (
              <>Same-switch comparison — {parityMatched ? 'matched audio, varying mods' : sourceParity?.isAllDspPlayback ? 'spec refs or mods (DSP playback)' : 'varying sources and/or mods'}.</>
            ) : isQuarantinedDspOverride ? (
              <>DSP-first override · quarantined switch loaded (reject DSP to compare scraped sources).</>
            ) : isDspFallback ? (
              <>Curated DSP fallback · no shared source across all {slotCount} slots.</>
            ) : sourceParity?.kind === 'all-dsp' ? (
              <>Engine: <strong className="font-semibold text-ink-2">SwitchLab Physical DSP</strong> · {sourceParity.totalCount}/{sourceParity.totalCount} slots · Synthesized playback.</>
            ) : sourceParity?.kind === 'matched-audio' ? (
              <>Matched source: <strong className="font-semibold text-ink-2">{sourceParity.dominantName}</strong> · shared single-rig recording (non-lab).</>
            ) : sourceParity?.kind === 'matched-spec' ? (
              <>Spec ref: <strong className="font-semibold text-ink-2">{sourceParity.dominantName}</strong> · {sourceParity.dominantCount}/{sourceParity.totalCount} slots · DSP playback.</>
            ) : parityMatched && !sourceParity ? (
              providerA && providerA.providerId !== 'keybumps-studio' && Boolean(providerA.audioUrl) ? (
                <>Matched source: <strong className="font-semibold text-ink-2">{providerA.providerName}</strong> · shared single-rig recording.</>
              ) : (
                <>Spec ref: <strong className="font-semibold text-ink-2">{providerA?.providerName || 'Curated Ref'}</strong> · DSP playback.</>
              )
            ) : isDspRejected ? (
              <>Mixed audio sources — DSP fallback rejected.</>
            ) : isDspUnavailable ? (
              <>Mixed audio sources — no common source or shared DSP.</>
            ) : sourceParity?.kind === 'mixed-spec' || sourceParity?.kind === 'partial-spec' ? (
              <>Mixed spec refs across slots · DSP playback.</>
            ) : (
              <>Mixed recording sources across slots — rigs differ.</>
            )}
            {lockSameProvider && !isDspFallback && parityMatched && (
              <span className="font-mono text-subtle tabular-nums whitespace-nowrap"> · {matchingCount} matching</span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDspFallback && onRejectDspFallback && (
            <button
              type="button"
              onClick={onRejectDspFallback}
              title={isQuarantinedDspOverride ? 'Reject DSP-first override and use matched scraped sources for Same Source' : 'Reject DSP fallback'}
              className="px-2 py-0.5 rounded border border-amber-mid/60 bg-surface text-amber-tint hover:border-amber-accent text-[10px] font-medium whitespace-nowrap"
            >
              Reject DSP
            </button>
          )}
          {isDspRejected && onAllowDspFallback && (
            <button
              type="button"
              onClick={onAllowDspFallback}
              className="px-2 py-0.5 rounded border border-amber-mid/60 bg-amber-soft text-amber-tint hover:border-amber-accent text-[10px] font-medium whitespace-nowrap"
            >
              Use DSP
            </button>
          )}
          {onOpenVisualGuide && (
            <button
              type="button"
              onClick={() => onOpenVisualGuide('same-source')}
              className="text-[11px] text-muted hover:text-ink flex items-center gap-1 whitespace-nowrap"
            >
              <HelpCircle className="w-3 h-3 shrink-0" /> Why Source Matters
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
