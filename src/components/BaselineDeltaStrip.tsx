import { Volume2 } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import { FAMILIAR_BASELINES, getBaselineRef } from '../data/baselineProfiles';
import { DEFAULT_MOD_RACK } from '../data/switches';
import type { BaselineId, SwitchProfile } from '../types/switch';
import { compareSwitchToBaseline } from '../utils/switchSummary';

interface BaselineDeltaStripProps {
  sw: SwitchProfile;
  baselineId: BaselineId;
  effectiveWeight?: number;
  onChangeBaseline: (id: BaselineId) => void;
  compact?: boolean;
}

export function BaselineDeltaStrip({
  sw,
  baselineId,
  effectiveWeight,
  onChangeBaseline,
  compact = false,
}: BaselineDeltaStripProps) {
  const delta = compareSwitchToBaseline(sw, baselineId, effectiveWeight);
  const ref = getBaselineRef(baselineId);

  return (
    <div className={`rounded-xl bg-canvas border border-line ${compact ? 'px-3 py-2.5' : 'p-3'} space-y-2.5 text-xs`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <label htmlFor={`baseline-sel-${sw.id}`} className="text-muted shrink-0">
            Compare to your current keyboard:
          </label>
          <select
            id={`baseline-sel-${sw.id}`}
            value={baselineId}
            onChange={(e) => onChangeBaseline(e.target.value as BaselineId)}
            className="w-full sm:w-auto max-w-full min-w-0 px-2.5 py-2 sm:py-1 text-base sm:text-xs bg-surface border border-line-strong rounded-lg text-ink focus:outline-none focus:border-amber-accent"
          >
            <option value="none">None selected</option>
            {FAMILIAR_BASELINES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {ref && (
          <button
            type="button"
            onClick={() => acousticEngine.playAuditionCycle(ref.audioProfile, { ...DEFAULT_MOD_RACK, bypassed: true })}
            className="px-2.5 py-1.5 sm:py-1 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center justify-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-3 h-3" />
            Hear {ref.shortName}
          </button>
        )}
      </div>

      {delta && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-4 gap-y-2 pt-2 border-t border-line">
          <div className="min-w-0">
            <span className="block text-[10px] uppercase tracking-wider text-subtle">Force Weight</span>
            <span className="text-amber-accent font-medium leading-snug">{delta.weightDelta}</span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase tracking-wider text-subtle">Sound Pitch</span>
            <span className="text-amber-tint leading-snug">{delta.pitchDelta}</span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase tracking-wider text-subtle">Volume</span>
            <span className="text-ink-2 leading-snug">{delta.loudnessDelta}</span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] uppercase tracking-wider text-subtle">Key Travel</span>
            <span className="text-ink-3 leading-snug">{delta.travelDelta}</span>
          </div>
        </div>
      )}
    </div>
  );
}
