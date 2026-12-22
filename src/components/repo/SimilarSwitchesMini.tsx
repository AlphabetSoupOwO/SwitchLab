import type { SwitchProfile } from '../../types/switch';
import { SwitchGlyph } from '../SwitchGlyph';

interface SimilarSwitchesMiniProps {
  similarSwitches: SwitchProfile[];
  onSelectSwitch: (id: string) => void;
  onAudition: (sw: SwitchProfile) => void;
}

export function SimilarSwitchesMini({
  similarSwitches,
  onSelectSwitch,
  onAudition,
}: SimilarSwitchesMiniProps) {
  if (similarSwitches.length === 0) return null;

  return (
    <div className="rounded-xl bg-canvas/85 border border-line p-2.5 space-y-2 w-full">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium uppercase tracking-wider text-muted">Similar Switches</span>
        <span className="text-subtle hidden sm:inline">Matched by sound &amp; weight</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-stretch">
        {similarSwitches.slice(0, 3).map((sim) => (
          <button
            key={sim.id}
            type="button"
            onClick={() => {
              onSelectSwitch(sim.id);
              onAudition(sim);
            }}
            className="flex items-center gap-2.5 h-full px-2.5 py-2 rounded-lg border border-line bg-surface hover:border-amber-mid hover:bg-surface-active transition-colors text-left min-w-0"
          >
            <span className="shrink-0 flex items-center justify-center"><SwitchGlyph sw={sim} size={26} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-ink leading-snug line-clamp-2 break-words" title={sim.name}>{sim.name}</div>
              <div className="text-[11px] text-muted capitalize leading-snug truncate">
                {sim.soundProfile} · {sim.bottomOutForce}gf
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
