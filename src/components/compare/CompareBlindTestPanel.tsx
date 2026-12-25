import { AudioLines, Play, Shuffle } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, ProviderSample, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor } from '../../utils/compareSlots';
import { classifyProviderProvenance, isModRackActive } from '../../utils/provenance';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';

export interface BlindTestEntry {
  uid: string;
  mysteryLabel: string;
  keyHint: string;
  color: string;
  sw: SwitchProfile;
  prov?: ProviderSample;
  mods: ModRackState;
  modSummary: string;
}

interface CompareBlindTestPanelProps {
  entries: BlindTestEntry[];
  blindPick: string | null;
  excludedQuarantinedCount?: number;
  onStartNewRound: () => void;
  onPick: (uid: string) => void;
  onAudition: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
}

export function CompareBlindTestPanel({
  entries, blindPick, excludedQuarantinedCount = 0, onStartNewRound, onPick, onAudition, onTypingBurst,
}: CompareBlindTestPanelProps) {
  const isDark = useIsDarkTheme();
  const gridCols = entries.length >= 3 ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';

  return (
    <section className="bg-surface border border-amber-mid rounded-xl p-4 sm:p-6 space-y-5 studio-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
        <div>
          <h3 className="text-base font-bold text-ink">Blind Acoustic Ear Test ({entries.length} Samples)</h3>
          <p className="text-xs text-muted">
            Names, sources, and mod setups are hidden so your ears decide without bias. Audition all {entries.length} samples, then pick the winner.
            {excludedQuarantinedCount > 0 && (
              <span className="block text-[11px] text-amber-tint mt-1">
                {excludedQuarantinedCount} quarantined {excludedQuarantinedCount === 1 ? 'slot was' : 'slots were'} excluded from this blind test.
              </span>
            )}
          </p>
        </div>
        <button
          type="button" onClick={onStartNewRound}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto transition-colors"
        >
          <Shuffle className="w-3.5 h-3.5" /> Shuffle New Round
        </button>
      </div>

      <div className={`grid ${gridCols} gap-4`}>
        {entries.map((entry) => {
          const pickedThis = blindPick === entry.uid;
          const labelColor = getReadableSlotColor(entry.color, isDark);
          return (
            <div
              key={entry.uid}
              className={`p-4 sm:p-5 rounded-xl bg-canvas border space-y-4 transition-colors ${
                pickedThis ? 'border-amber-accent' : 'border-line'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold" style={{ color: labelColor }}>
                  MYSTERY {entry.mysteryLabel}
                </span>
                <span className="font-mono text-xs text-subtle">Key {entry.keyHint}</span>
              </div>

              {blindPick ? (
                <div className="flex items-start gap-3 p-3 rounded-lg bg-surface border border-line">
                  <SwitchGlyph sw={entry.sw} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-ink leading-snug break-words">{entry.sw.name}</div>
                    <div className="text-xs text-muted capitalize leading-snug mt-0.5">
                      {entry.sw.type} · {entry.sw.soundProfile} · {entry.sw.bottomOutForce}gf
                    </div>
                    <div className="text-[11px] font-mono text-amber-tint leading-snug mt-0.5 break-words">
                      {entry.prov?.providerName || 'DSP'} · {entry.modSummary}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {(() => {
                        const p = classifyProviderProvenance(entry.prov);
                        return <ProvenanceBadge kind={p.kind} label={p.label} title={p.detail} showIcon={false} />;
                      })()}
                      {isModRackActive(entry.mods) && (
                        <ProvenanceBadge
                          kind="modeled"
                          label="Mod Sim"
                          title="Active mods are simulated via real-time RBJ biquad DSP — not lab recordings."
                          showIcon={false}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-lg bg-surface border border-line-soft text-xs text-subtle font-mono text-center">
                  Identity, source &amp; mods hidden until you vote
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button" onClick={() => onAudition(entry.sw, entry.prov?.providerId, entry.mods)}
                  className="flex-1 py-2.5 sm:py-2 px-3 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-panel border border-line-strong text-ink hover:border-amber-mid flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3 h-3" fill="currentColor" /> Play {entry.mysteryLabel}
                </button>
                {onTypingBurst && (
                  <button
                    type="button" onClick={() => onTypingBurst(entry.sw, entry.prov?.providerId, entry.mods)}
                    className="flex-1 py-2.5 sm:py-2 px-3 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg bg-panel border border-line-strong text-ink-3 hover:border-amber-mid flex items-center justify-center gap-1.5"
                  >
                    <AudioLines className="w-3.5 h-3.5" /> Burst {entry.mysteryLabel}
                  </button>
                )}
                <button
                  type="button" disabled={Boolean(blindPick)} onClick={() => onPick(entry.uid)}
                  className="w-full py-2.5 sm:py-2 px-3 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover disabled:opacity-45 transition-colors"
                >
                  {pickedThis ? `You Picked ${entry.mysteryLabel}` : `Vote ${entry.mysteryLabel} Sounds Better`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
