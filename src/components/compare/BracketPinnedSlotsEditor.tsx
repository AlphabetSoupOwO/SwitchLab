import { useState } from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import type { BracketPinMode, BracketPinnedSlot } from '../../types/bracket';
import type { PlannedRound } from '../../utils/bracketCustomPlanner';
import type { SwitchProfile } from '../../types/switch';
import { resolveSameSourceHierarchy } from '../../utils/compareSourceHierarchy';
import { SwitchPickerModal } from '../picker/SwitchPickerModal';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';

interface BracketPinnedSlotsEditorProps {
  switches: SwitchProfile[];
  switchMap: Map<string, SwitchProfile>;
  rounds: PlannedRound[];
  pinnedSlots: BracketPinnedSlot[];
  lockSameProvider?: boolean;
  rejectDspFallback?: boolean;
  showCostPredictor?: boolean;
  onChange: (next: BracketPinnedSlot[]) => void;
}

export function BracketPinnedSlotsEditor({
  switches,
  switchMap,
  rounds,
  pinnedSlots,
  lockSameProvider = true,
  rejectDspFallback = false,
  showCostPredictor = false,
  onChange,
}: BracketPinnedSlotsEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const r0MatchesCount = rounds[0]?.matchSizes.reduce((a, b) => a + b, 0) || 4;
  const laterRounds = rounds.filter((r) => r.roundIndex >= 1);
  const pinnedSwitches = pinnedSlots.map((p) => switchMap.get(p.switchId)).filter((s): s is SwitchProfile => Boolean(s));
  const pinnedSourcePlan = pinnedSwitches.length >= 2 ? resolveSameSourceHierarchy(pinnedSwitches, rejectDspFallback) : null;

  const handleAddSwitch = (switchId: string) => {
    if (!switchId || pinnedSlots.some((p) => p.switchId === switchId)) return;
    const defaultMode: BracketPinMode = rounds[0]?.byeCount > 0 ? 'auto-bye' : 'round1';
    const next: BracketPinnedSlot[] = [
      ...pinnedSlots,
      {
        switchId,
        mode: defaultMode,
        slotIndex: 0,
        targetRound: laterRounds[0]?.roundIndex ?? 1,
      },
    ];
    onChange(next);
  };

  const updatePin = (switchId: string, patch: Partial<BracketPinnedSlot>) => {
    onChange(pinnedSlots.map((p) => (p.switchId === switchId ? { ...p, ...patch } : p)));
  };

  const removePin = (switchId: string) => {
    onChange(pinnedSlots.filter((p) => p.switchId !== switchId));
  };

  return (
    <div className="p-3 rounded-lg bg-canvas border border-line-soft space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Lock className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          <span>Guaranteed &amp; Pinned Switches ({pinnedSlots.length})</span>
        </div>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1 whitespace-nowrap"
        >
          <Plus className="w-3 h-3" />
          Pin Switch
        </button>
      </div>

      {pinnedSlots.length === 0 ? (
        <p className="text-[11px] text-muted leading-snug">
          Lock favorites into fixed Round 1 slots, grant automatic Round 1 byes, or pre-seed directly into later rounds.
        </p>
      ) : (
        <div className="space-y-2">
          {pinnedSlots.map((pin) => {
            const sw = switchMap.get(pin.switchId);
            return (
              <div
                key={pin.switchId}
                className="p-2 rounded-lg bg-surface border border-line flex flex-col sm:flex-row sm:items-center gap-2 min-w-0"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {sw && <SwitchGlyph sw={sw} size={22} />}
                  <span className="text-xs font-medium text-ink truncate">
                    {sw?.name || pin.switchId}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <select
                    value={pin.mode}
                    onChange={(e) => {
                      const mode = e.target.value as BracketPinMode;
                      updatePin(pin.switchId, {
                        mode,
                        slotIndex: mode === 'round1' ? (pin.slotIndex ?? 0) : undefined,
                        targetRound: mode === 'round-seed' ? (pin.targetRound ?? (laterRounds[0]?.roundIndex ?? 1)) : undefined,
                      });
                    }}
                    aria-label={`Pin rule for ${sw?.name || 'switch'}`}
                    className="px-2 py-1 text-[11px] rounded-md border border-line bg-canvas text-ink"
                  >
                    <option value="round1">Fixed R1 Slot</option>
                    <option value="auto-bye">Auto-Bye (Skip R1)</option>
                    <option value="round-seed">Pre-Seed Round</option>
                  </select>

                  {pin.mode === 'round1' && (
                    <select
                      value={Math.min(Math.max(0, pin.slotIndex ?? 0), Math.max(0, r0MatchesCount - 1))}
                      onChange={(e) => updatePin(pin.switchId, { slotIndex: Number(e.target.value) })}
                      aria-label="Round 1 slot"
                      className="px-2 py-1 text-[11px] font-mono rounded-md border border-line bg-canvas text-ink"
                    >
                      {Array.from({ length: Math.max(2, r0MatchesCount) }, (_, i) => (
                        <option key={i} value={i}>Slot #{i + 1}</option>
                      ))}
                    </select>
                  )}

                  {pin.mode === 'round-seed' && (
                    <select
                      value={pin.targetRound ?? 1}
                      onChange={(e) => updatePin(pin.switchId, { targetRound: Number(e.target.value) })}
                      aria-label="Target round"
                      className="px-2 py-1 text-[11px] rounded-md border border-line bg-canvas text-ink"
                    >
                      {[1, 2, 3].map((rIdx) => {
                        const match = rounds.find((rd) => rd.roundIndex === rIdx);
                        return (
                          <option key={rIdx} value={rIdx}>
                            {match ? match.label : `Round ${rIdx + 1}`}
                          </option>
                        );
                      })}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => removePin(pin.switchId)}
                    aria-label={`Unpin ${sw?.name || 'switch'}`}
                    className="p-1.5 rounded-md border border-line bg-canvas text-muted hover:text-rose-300 hover:border-rose-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pinnedSourcePlan && pinnedSourcePlan.mode !== 'common-scraped' && (
        <div className="pt-1.5 border-t border-line-soft flex flex-wrap items-center gap-1.5 text-[10.5px] text-subtle">
          <ProvenanceBadge
            kind={pinnedSourcePlan.mode === 'dsp-fallback' ? 'modeled' : 'mixed'}
            label={pinnedSourcePlan.mode === 'dsp-fallback' ? 'DSP fallback' : 'Mixed source'}
            title={
              pinnedSourcePlan.mode === 'mixed' && pinnedSourcePlan.reason === 'dsp-rejected'
                ? 'DSP fallback is rejected and pinned switches lack a shared scraped mic rig.'
                : 'Pinned switches do not share a single scraped mic rig. Affected matchups fall back to SwitchLab Physical DSP (or mixed rigs if DSP is rejected).'
            }
          />
          <span className="leading-snug">
            {pinnedSourcePlan.mode === 'dsp-fallback'
              ? lockSameProvider
                ? 'Pinned picks lack a shared scraped mic rig — matchups may use SwitchLab Physical DSP.'
                : 'Pinned picks lack a shared scraped mic rig — Any Source may compare mixed rigs or DSP fallback.'
              : pinnedSourcePlan.reason === 'dsp-rejected'
                ? 'DSP fallback is rejected — pinned picks span different mic/board rigs.'
                : 'Pinned picks span different recording rigs unless SwitchLab DSP is used.'}
          </span>
        </div>
      )}

      <SwitchPickerModal
        open={pickerOpen}
        title="Pin Guaranteed Switch"
        subtitle="Select a switch to lock into a fixed slot, auto-bye, or later round."
        switches={switches}
        selectedSwitchId=""
        showCostPredictor={showCostPredictor}
        onSelect={handleAddSwitch}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
