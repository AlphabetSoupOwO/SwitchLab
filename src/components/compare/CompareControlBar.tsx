import { AlertTriangle, ArrowLeftRight, CheckCircle2, EyeOff, HelpCircle, Link2, Link2Off, Plus, Square } from 'lucide-react';
import type { ProviderSample } from '../../types/switch';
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
  onAddSlot: () => void;
  onRandomMix: (count: number) => void;
  onToggleLockSameProvider: () => void;
  onToggleBlindMode: () => void;
  onPlaySequence: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function CompareControlBar({
  slotCount, maxSlots, lockSameProvider, blindMode, isAllSameSource, hasSameSwitchVariants,
  isSequencing, matchingCount, providerA, onAddSlot, onRandomMix, onToggleLockSameProvider,
  onToggleBlindMode, onPlaySequence, onOpenVisualGuide,
}: CompareControlBarProps) {
  return (
    <section className="bg-surface border border-line rounded-lg p-4 space-y-3 studio-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-ink">Side-by-Side Acoustic Compare Lab ({slotCount}/{maxSlots})</h2>
          <p className="text-xs text-muted">
            <span className="hidden md:inline">Press keys <span className="font-mono text-amber-accent">1–{slotCount}</span> to rapidly audition slots. Compare up to {maxSlots} switches, sources, or mod builds.</span>
            <span className="md:hidden">Tap Play on any slot or Hear All below to compare up to {maxSlots} switches.</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto min-w-0 max-w-full">
          {!blindMode && slotCount < maxSlots && (
            <button
              type="button" onClick={onAddSlot}
              className="flex-1 min-[520px]:flex-none px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-md border border-[#B45309]/50 dark:border-[#F59E0B]/60 bg-amber-soft text-amber-tint hover:opacity-90 flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" /> Add Switch ({slotCount}/{maxSlots})
            </button>
          )}
          <RandomMixControl onRandomize={onRandomMix} label="Random Mix" />
          <button
            type="button" onClick={onToggleLockSameProvider}
            className={`flex-1 min-[520px]:flex-none px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              lockSameProvider ? 'border-[#F59E0B]/60 bg-[#F59E0B]/12 text-amber-tint' : 'border-line-strong bg-canvas text-ink-3 hover:border-line-strong hover:text-ink'
            }`}
          >
            {lockSameProvider ? <Link2 className="w-3.5 h-3.5 shrink-0" /> : <Link2Off className="w-3.5 h-3.5 shrink-0" />}
            <span>{lockSameProvider ? 'Same Source' : 'Any Source'}</span>
          </button>
          <button
            type="button" onClick={onToggleBlindMode}
            className={`flex-1 min-[520px]:flex-none px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md border flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              blindMode ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint' : 'border-line-strong bg-canvas text-ink-3 hover:border-[#06B6D4]'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5 shrink-0" /> {blindMode ? 'Exit Blind' : 'Blind Test'}
          </button>
          <button
            type="button" onClick={onPlaySequence}
            className="w-full min-[520px]:w-auto px-4 py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#9A4108] dark:hover:bg-[#FBBF24] transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {isSequencing ? <Square className="w-3.5 h-3.5 shrink-0" fill="currentColor" /> : <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />}
            {isSequencing ? 'Stop Sequence' : slotCount === 2 ? (blindMode ? 'Alternate 1 → 2' : 'Alternate A → B') : `Hear All (${slotCount})`}
          </button>
          {onOpenVisualGuide && (
            <button type="button" onClick={() => onOpenVisualGuide('same-source')} className="px-2.5 py-1.5 text-xs text-cyan-accent hover:text-cyan-tint flex items-center justify-center sm:justify-start gap-1 whitespace-nowrap">
              <HelpCircle className="w-3.5 h-3.5 shrink-0" /> Why Source Matters
            </button>
          )}
        </div>
      </div>

      <div className={`px-3 py-2 rounded-md border text-xs flex flex-wrap items-center justify-between gap-2 ${
        isAllSameSource ? 'border-[#047857]/35 dark:border-[#059669]/35 bg-emerald-soft text-emerald-accent' : 'border-[#B45309]/40 dark:border-[#D97706]/40 bg-amber-soft text-amber-tint'
      }`}>
        <div className="flex items-center gap-2">
          {isAllSameSource ? <CheckCircle2 className="w-4 h-4 text-emerald-accent shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-accent shrink-0" />}
          <span>
            {hasSameSwitchVariants
              ? <>Same-switch comparison active — testing differences across {isAllSameSource ? 'mod setups on matched audio' : 'recording sources and/or mod setups'}.</>
              : isAllSameSource
                ? <>Matched audio source: <strong>{providerA?.providerName}</strong> — same microphone and board rig for an apples-to-apples comparison.</>
                : <>Mixed audio sources across slots — microphone &amp; board setups differ between slots.</>}
          </span>
        </div>
        {lockSameProvider && <span className="font-mono text-[11px] opacity-85 shrink-0 tabular-nums">{matchingCount} matching switches</span>}
      </div>
    </section>
  );
}
