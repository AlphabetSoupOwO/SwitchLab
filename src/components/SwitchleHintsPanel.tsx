import { Eye, Lock } from 'lucide-react';
import type { SwitchProfile } from '../types/switch';
import { maskSwitchName } from '../utils/switchleEngine';
import { formatMountPinsLabel } from '../utils/switchVariants';
import { ForceCurveChart } from './ForceCurveChart';

interface SwitchleHintsPanelProps {
  target: SwitchProfile;
  revealedHints: number;
  finished: boolean;
  onRevealNextHint: () => void;
}

export function SwitchleHintsPanel({ target, revealedHints, finished, onRevealNextHint }: SwitchleHintsPanelProps) {
  const effectiveRevealed = finished ? 5 : revealedHints;

  const hints = [
    {
      step: 1,
      title: 'Force Curve Profile',
      content: (
        <div className="space-y-1.5">
          <p className="text-[11px] text-muted">
            Hover the curve to inspect actuation travel vs force shape (name hidden).
          </p>
          <ForceCurveChart
            primary={target}
            overlays={[{ sw: target, springSwapWeight: null, color: '#F59E0B', label: 'Mystery Switch' }]}
            height={150}
          />
        </div>
      ),
    },
    {
      step: 2,
      title: 'Housing & Stem Material',
      content: (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          <div><span className="text-[10px] text-subtle block">STEM</span><span className="text-ink font-semibold">{target.stemMaterial}</span></div>
          <div><span className="text-[10px] text-subtle block">TOP HOUSING</span><span className="text-ink font-semibold">{target.topHousing}</span></div>
          <div><span className="text-[10px] text-subtle block">BOTTOM</span><span className="text-ink font-semibold">{target.bottomHousing}</span></div>
          <div><span className="text-[10px] text-subtle block">PINS</span><span className="text-ink font-semibold">{formatMountPinsLabel(target)}</span></div>
        </div>
      ),
    },
    {
      step: 3,
      title: 'Fundamental Pitch & Signature',
      content: (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
          <div><span className="text-[10px] text-subtle block">FUNDAMENTAL</span><span className="text-amber-accent font-semibold">{target.acousticSignature.fundamentalHz} Hz</span></div>
          <div><span className="text-[10px] text-subtle block">BOTTOM-OUT</span><span className="text-amber-tint font-semibold">{target.acousticSignature.bottomOutHz} Hz</span></div>
          <div><span className="text-[10px] text-subtle block">DECAY</span><span className="text-ink font-semibold">{target.acousticSignature.decayMs} ms</span></div>
          <div><span className="text-[10px] text-subtle block">SOUND PROFILE</span><span className="text-ink font-semibold capitalize">{target.soundProfile}</span></div>
        </div>
      ),
    },
    {
      step: 4,
      title: 'Switch Type, Weight & Travel',
      content: (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
          <div><span className="text-[10px] text-subtle block">TYPE</span><span className="text-amber-accent font-semibold capitalize">{target.type}</span></div>
          <div><span className="text-[10px] text-subtle block">FORCE</span><span className="text-ink font-semibold">{target.actuationForce}g / {target.bottomOutForce}g</span></div>
          <div><span className="text-[10px] text-subtle block">TRAVEL</span><span className="text-ink font-semibold">{target.preTravel} / {target.totalTravel} mm</span></div>
          <div><span className="text-[10px] text-subtle block">FACTORY LUBE</span><span className="text-ink font-semibold">{target.factoryLubed ? 'Yes' : 'Dry / Stock'}</span></div>
        </div>
      ),
    },
    {
      step: 5,
      title: 'Brand & Initials Clue',
      content: (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono">
          <div><span className="text-[10px] text-subtle block">MAKER</span><span className="text-ink font-semibold">{target.brand}</span></div>
          <div><span className="text-[10px] text-subtle block">MASKED NAME</span><span className="text-amber-tint font-semibold tracking-wider">{maskSwitchName(target.name)}</span></div>
          <div><span className="text-[10px] text-subtle block">SPRING</span><span className="text-ink font-semibold">{target.springSpec}</span></div>
        </div>
      ),
    },
  ];

  return (
    <div className="p-3.5 rounded-xl bg-canvas border border-line space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold text-ink">Progressive Acoustic & Spec Hints</h3>
          <p className="text-[11px] text-muted">
            Wrong guesses unlock the next clue automatically, or reveal early below ({Math.min(5, effectiveRevealed)}/5 unlocked).
          </p>
        </div>
        {!finished && effectiveRevealed < 5 && (
          <button
            type="button"
            onClick={onRevealNextHint}
            className="px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            Reveal Hint {effectiveRevealed + 1}
          </button>
        )}
      </div>

      <div className="space-y-2">
        {hints.map((h) => {
          const unlocked = effectiveRevealed >= h.step;
          return (
            <div
              key={h.step}
              className={`rounded-lg border p-2.5 transition-colors ${
                unlocked ? 'border-line-strong bg-surface' : 'border-line-soft bg-surface/40 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink">
                  {h.step}. {h.title}
                </span>
                {!unlocked && (
                  <span className="text-[11px] font-mono text-subtle flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                )}
              </div>
              {unlocked && <div className="mt-2 pt-2 border-t border-line-soft">{h.content}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
