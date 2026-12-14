import { AudioLines, Volume2 } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { deriveSwitchIntelligence } from '../utils/switchIntelligence';
import { getSwitchQuickSummary } from '../utils/switchSummary';

interface SimpleStageCardProps {
  sw: SwitchProfile;
  mods: ModRackState;
  onToggleBypass: () => void;
  onAudition: () => void;
}

export function SimpleStageCard({
  sw,
  mods,
  onToggleBypass,
  onAudition,
}: SimpleStageCardProps) {
  const summary = getSwitchQuickSummary(sw);
  const intel = deriveSwitchIntelligence(sw);
  const effectiveWeight = !mods.bypassed && mods.springSwapWeight ? mods.springSwapWeight : sw.bottomOutForce;
  const topUseCase = intel.useCases[0];
  const topTip = intel.prescriptions[0];

  const travelNote = sw.totalTravel <= 3.6
    ? 'Shorter, snappier travel'
    : 'Classic full travel';
  const prepNote = sw.factoryLubed ? 'Factory-lubed feel' : 'Crisp dry stock';

  return (
    <div className="bg-surface border border-line rounded-lg p-4 h-full flex flex-col justify-between gap-4 studio-card">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-line">
        <div className="space-y-1">
          <div className="text-xs text-muted">
            {sw.brand} · <span className="capitalize text-amber-accent">{sw.soundProfile}</span> · {summary.feelBadge}
          </div>
          <h3 className="text-base font-bold text-ink">{sw.name}</h3>
          <p className="text-xs text-ink-3">
            {summary.soundCue} · <span className="text-cyan-accent font-medium">{intel.simpleVerdictLine}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleBypass}
            className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
              mods.bypassed
                ? 'border-line-strong bg-canvas text-ink-3 hover:border-line-strong hover:text-ink'
                : 'border-[#B45309]/50 dark:border-[#F59E0B]/55 bg-amber-soft text-amber-tint font-semibold'
            }`}
          >
            {mods.bypassed ? 'Stock Sound' : 'Mods Active'}
          </button>
          <button
            type="button"
            onClick={() => acousticEngine.playTypingBurst(sw, mods)}
            className="px-2.5 py-1.5 text-xs font-medium rounded border border-line-strong bg-canvas text-ink-2 hover:border-[#0E7490] dark:hover:border-[#06B6D4] flex items-center gap-1.5 whitespace-nowrap"
          >
            <AudioLines className="w-3.5 h-3.5 text-cyan-accent" />
            Hear Typing
          </button>
          <button
            type="button"
            onClick={onAudition}
            className="px-3 py-1.5 text-xs font-semibold rounded bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#9A4108] dark:hover:bg-[#FBBF24] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Hear Key
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-2.5 rounded-md bg-canvas border border-line-soft space-y-1">
          <div className="text-subtle">Finger Effort ({effectiveWeight}g)</div>
          <div className="text-ink font-medium">{summary.effortAnalogy}</div>
        </div>
        <div className="p-2.5 rounded-md bg-canvas border border-line-soft space-y-1">
          <div className="text-subtle">Room Volume ({summary.loudnessScore.toFixed(1)}/5)</div>
          <div className="text-ink font-medium">{summary.loudnessLabel}</div>
        </div>
      </div>

      <div className="rounded-md bg-canvas border border-line px-3 py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="min-w-0 space-y-0.5">
          <span className="block text-[10px] uppercase tracking-wider text-subtle">Best Match</span>
          <span className="block text-ink font-medium leading-snug">{topUseCase.label}</span>
          <span className="block text-[11px] text-cyan-accent leading-snug">{intel.roomVerdict}</span>
        </div>
        <div className="min-w-0 space-y-0.5">
          <span className="block text-[10px] uppercase tracking-wider text-subtle">Keystroke Feel</span>
          <span className="block text-ink font-medium capitalize leading-snug">{sw.type} · {travelNote}</span>
          <span className="block text-[11px] text-muted leading-snug">{prepNote}</span>
        </div>
        <div className="min-w-0 space-y-0.5">
          <span className="block text-[10px] uppercase tracking-wider text-subtle">Simple Mod Tip</span>
          <span className="block text-ink font-medium leading-snug">
            {topTip && topTip.priority !== 'optional' ? topTip.title : 'Ready straight out of the box'}
          </span>
          <span className="block text-[11px] text-amber-accent leading-snug">
            {topTip ? topTip.impactLabel : 'Balanced stock tuning'}
          </span>
        </div>
      </div>
    </div>
  );
}
