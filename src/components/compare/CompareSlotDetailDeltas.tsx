import type { ModRackState, SwitchProfile } from '../../types/switch';
import { buildReferencePeerHighlights, buildSlotVsReferenceDeltas } from '../../utils/compareSlotDelta';
import { computeModdedRatingsVector } from '../../utils/modRatings';

interface CompareSlotDetailDeltasProps {
  slotLabel: string;
  sw: SwitchProfile;
  effectiveMods: ModRackState;
  modsActive: boolean;
  refSwitch?: SwitchProfile;
  refMods?: ModRackState;
  availableSwitches: SwitchProfile[];
}

const CHARACTER_AXES = [
  { key: 'smooth', label: 'Smooth', index: 2 },
  { key: 'warmth', label: 'Warmth', index: 0 },
  { key: 'quiet', label: 'Quiet', index: 4 },
  { key: 'speed', label: 'Speed', index: 5 },
] as const;

export function CompareSlotDetailDeltas({
  slotLabel,
  sw,
  effectiveMods,
  modsActive,
  refSwitch,
  refMods,
  availableSwitches,
}: CompareSlotDetailDeltasProps) {
  const showRefDelta = slotLabel !== 'A' && Boolean(refSwitch);
  const deltas = showRefDelta && refSwitch
    ? buildSlotVsReferenceDeltas(sw, effectiveMods, refSwitch, refMods)
    : null;
  const peers = !showRefDelta ? buildReferencePeerHighlights(sw, availableSwitches) : null;
  const ratingsVec = computeModdedRatingsVector(sw, effectiveMods);

  return (
    <div className="space-y-4 min-w-0">
      {deltas && refSwitch ? (
        <section className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 min-w-0">
            <h3 className="text-[11px] font-semibold tracking-wide text-muted">
              Compared to Slot A
            </h3>
            <span className="text-[11px] text-subtle truncate max-w-[180px]" title={refSwitch.name}>
              {refSwitch.name}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line-soft pt-2.5">
            {deltas.map((item) => (
              <div
                key={item.id}
                className={`pb-2 border-b border-line-soft min-w-0 ${item.id === 'effort' ? 'col-span-2 flex items-baseline justify-between gap-2' : ''}`}
              >
                <div className="text-[11px] text-subtle leading-tight">{item.label}</div>
                <div className={`${item.id === 'effort' ? 'text-right' : 'mt-0.5'} min-w-0`}>
                  <div className={`text-xs font-semibold leading-snug ${item.changed ? 'text-ink' : 'text-ink-2'}`}>
                    {item.deltaText}
                  </div>
                  <div className="text-[10.5px] font-mono tabular-nums text-subtle leading-tight mt-0.5">
                    {item.detailText}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : peers ? (
        <section className="space-y-2">
          <div className="flex items-baseline justify-between gap-2 min-w-0">
            <h3 className="text-[11px] font-semibold tracking-wide text-muted">
              Reference vs. peers
            </h3>
            <span className="text-[11px] font-mono tabular-nums text-subtle whitespace-nowrap">
              {peers.peerCount} {peers.peerLabel}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line-soft pt-2.5">
            {peers.items.map((item) => (
              <div key={item.label} className="pb-2 border-b border-line-soft min-w-0">
                <div className="text-[11px] text-subtle leading-tight">{item.label}</div>
                <div className="text-xs font-semibold text-ink leading-snug mt-0.5">{item.value}</div>
                <div className="text-[10.5px] font-mono tabular-nums text-subtle leading-tight mt-0.5">
                  {item.detail}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-2 min-w-0">
          <h3 className="text-[11px] font-semibold tracking-wide text-muted">
            Character snapshot
          </h3>
          <span className="text-[10.5px] text-subtle whitespace-nowrap">
            {modsActive ? 'Est. with active mods' : 'Est. stock (0–100)'}
          </span>
        </div>
        <div className="space-y-2 border-t border-line-soft pt-2.5">
          {CHARACTER_AXES.map(({ key, label, index }) => {
            const val = ratingsVec[index];
            return (
              <div key={key} className="grid grid-cols-[62px_1fr_30px] items-center gap-2.5 text-xs">
                <span className="text-muted text-[11px]">{label}</span>
                <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-accent transition-[width] duration-200"
                    style={{ width: `${val}%` }}
                  />
                </div>
                <span className="font-mono tabular-nums text-[11px] font-medium text-ink text-right">{val}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
