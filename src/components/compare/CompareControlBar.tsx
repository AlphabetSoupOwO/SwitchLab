import { AlertTriangle, ArrowLeftRight, CheckCircle2, Cpu, EyeOff, HelpCircle, Link2, Link2Off, Plus, Square } from 'lucide-react';
import type { ProviderSample } from '../../types/switch';
import type { SameSourceResolution } from '../../utils/compareSlots';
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
  isSequencing, matchingCount, providerA, sourcePlan, onAddSlot, onRandomMix, onToggleLockSameProvider,
  onRejectDspFallback, onAllowDspFallback, onToggleBlindMode, onPlaySequence, onOpenVisualGuide,
}: CompareControlBarProps) {
  const isDspFallback = Boolean(lockSameProvider && sourcePlan?.mode === 'dsp-fallback');
  const isDspRejected = Boolean(lockSameProvider && sourcePlan?.mode === 'mixed' && sourcePlan.reason === 'dsp-rejected');
  const isDspUnavailable = Boolean(lockSameProvider && sourcePlan?.mode === 'mixed' && sourcePlan.reason === 'dsp-unavailable');
  return (
    <section className="bg-surface border border-line rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-3 studio-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-4">
        <div className="space-y-0.5 sm:space-y-1">
          <h2 className="text-sm sm:text-base font-bold text-ink">Side-by-Side Acoustic Compare Lab ({slotCount}/{maxSlots})</h2>
          <p className="text-[11px] sm:text-xs text-muted">
            <span className="hidden md:inline">Press keys <span className="font-mono text-ink">1–{slotCount}</span> to rapidly audition slots. Compare up to {maxSlots} switches, sources, or mod builds.</span>
            <span className="md:hidden">Tap Play on any slot or Hear All below to compare up to {maxSlots} switches.</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto min-w-0 max-w-full">
          {!blindMode && slotCount < maxSlots && (
            <button
              type="button" onClick={onAddSlot}
              className="flex-1 min-[520px]:flex-none px-2.5 sm:px-3 py-1.5 sm:py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-canvas text-ink hover:border-amber-accent flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" /> Add ({slotCount}/{maxSlots})
            </button>
          )}
          <RandomMixControl onRandomize={onRandomMix} label="Random Mix" />
          <button
            type="button" aria-pressed={lockSameProvider} onClick={onToggleLockSameProvider}
            className={`flex-1 min-[520px]:flex-none px-2.5 sm:px-3 py-1.5 sm:py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              lockSameProvider ? 'border-amber-accent/60 bg-surface-active text-ink font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            {lockSameProvider ? <Link2 className="w-3.5 h-3.5 shrink-0" /> : <Link2Off className="w-3.5 h-3.5 shrink-0" />}
            <span>{lockSameProvider ? 'Same Source' : 'Any Source'}</span>
          </button>
          <button
            type="button" aria-pressed={blindMode} onClick={onToggleBlindMode}
            className={`flex-1 min-[520px]:flex-none px-2.5 sm:px-3 py-1.5 sm:py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              blindMode ? 'border-amber-accent/60 bg-surface-active text-ink font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" /> {blindMode ? 'Exit Blind' : 'Blind Test'}
          </button>
          <button
            type="button" onClick={onPlaySequence}
            className="w-full min-[520px]:w-auto px-3.5 sm:px-4 py-1.5 sm:py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {isSequencing ? <Square className="w-3.5 h-3.5 shrink-0" fill="currentColor" /> : <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />}
            {isSequencing ? 'Stop Sequence' : slotCount === 2 ? (blindMode ? 'Alternate 1 → 2' : 'Alternate A → B') : `Hear All (${slotCount})`}
          </button>
          {onOpenVisualGuide && (
            <button type="button" onClick={() => onOpenVisualGuide('same-source')} className="px-2 py-1.5 text-xs text-muted hover:text-ink flex items-center justify-center sm:justify-start gap-1 whitespace-nowrap">
              <HelpCircle className="w-3.5 h-3.5 shrink-0" /> Why Source Matters
            </button>
          )}
        </div>
      </div>

      <div className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-2 text-ink-2 ${
        isDspFallback ? 'border-amber-mid bg-amber-soft/50' : 'border-line bg-canvas'
      }`}>
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          {isDspFallback ? (
            <Cpu className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : isAllSameSource ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          )}
          <span className="leading-snug">
            {hasSameSwitchVariants ? (
              <>Same-switch comparison active — testing differences across {isAllSameSource ? 'mod setups on matched audio' : 'recording sources and/or mod setups'}.</>
            ) : isDspFallback ? (
              <>No common scraped source across these switches — using <strong>SwitchLab Physical DSP</strong> for all slots to keep comparison matched.</>
            ) : isAllSameSource ? (
              providerA && providerA.providerId !== 'keybumps-studio' && Boolean(providerA.audioUrl) ? (
                <>Matched source: <strong>{providerA.providerName}</strong> — shared single-rig mic &amp; board recording (non-lab).</>
              ) : (
                <>Matched source: <strong>{providerA?.providerName || 'Curated Ref'}</strong> — no raw WAV attached; playback shaped via SwitchLab Physical DSP.</>
              )
            ) : isDspRejected ? (
              <>Mixed audio sources across slots — microphone &amp; board setups differ (SwitchLab DSP fallback rejected).</>
            ) : isDspUnavailable ? (
              <>Mixed audio sources across slots — no common scraped source and SwitchLab DSP was unavailable for all slots.</>
            ) : (
              <>Mixed audio sources across slots — microphone &amp; board setups differ between slots.</>
            )}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isDspFallback && onRejectDspFallback && (
            <button
              type="button"
              onClick={onRejectDspFallback}
              className="px-2.5 py-1 rounded-md border border-amber-mid bg-surface text-amber-tint hover:border-amber-accent text-[11px] font-medium whitespace-nowrap"
            >
              Reject DSP
            </button>
          )}
          {isDspRejected && onAllowDspFallback && (
            <button
              type="button"
              onClick={onAllowDspFallback}
              className="px-2.5 py-1 rounded-md border border-amber-mid bg-amber-soft text-amber-tint hover:border-amber-accent text-[11px] font-medium whitespace-nowrap"
            >
              Use SwitchLab DSP
            </button>
          )}
          {lockSameProvider && !isDspFallback && isAllSameSource && (
            <span className="font-mono text-[11px] text-muted tabular-nums">{matchingCount} matching switches</span>
          )}
        </div>
      </div>
    </section>
  );
}
