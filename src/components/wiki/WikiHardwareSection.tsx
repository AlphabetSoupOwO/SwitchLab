import { PlayCircle } from 'lucide-react';
import {
  WIKI_KEYCAP_GUIDE,
  WIKI_MOUNT_STYLES,
  WIKI_PLATE_LADDER,
  WIKI_POLYMER_GUIDE,
  WIKI_SPRING_GUIDE,
} from '../../data/wikiHardwareData';
import type { VisualDemoTopic } from '../FeatureVisualDemos';

interface WikiHardwareSectionProps {
  showNumbersHardware: boolean;
  showBuildHardware: boolean;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}

export function WikiHardwareSection({
  showNumbersHardware,
  showBuildHardware,
  onOpenVisualGuide,
}: WikiHardwareSectionProps) {
  return (
    <div className="space-y-8">
      {showNumbersHardware && (
        <div className="space-y-4">
          <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">Spring Geometry Cheat Sheet</h3>
                <p className="text-xs text-muted">Two switches with identical 62g labels feel completely different depending on spring length and stages.</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenVisualGuide('force-curve')}
                className="text-xs font-medium text-amber-tint hover:underline flex items-center gap-1 shrink-0"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                Visual Curve
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line text-[11px] text-muted">
                    <th className="py-2 pr-3 font-semibold">Spring Style</th>
                    <th className="py-2 pr-3 font-semibold">Length</th>
                    <th className="py-2 pr-3 font-semibold">How It Feels</th>
                    <th className="py-2 font-semibold">Best For</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {WIKI_SPRING_GUIDE.map((row) => (
                    <tr key={row.style}>
                      <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap">{row.style}</td>
                      <td className="py-2.5 pr-3 font-mono text-amber-accent whitespace-nowrap">{row.lengthMm}</td>
                      <td className="py-2.5 pr-3 text-muted">{row.feelEffect}</td>
                      <td className="py-2.5 text-ink-2">{row.bestFor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
            <div>
              <h3 className="text-sm font-bold text-ink">Switch Plastics (Polymers) Compared</h3>
              <p className="text-xs text-muted">Top housing shapes upstroke sound; bottom housing + stem control glide smoothness and bottom-out warmth.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {WIKI_POLYMER_GUIDE.map((poly) => (
                <div key={poly.material} className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">{poly.material}</span>
                    <span className="text-[11px] font-mono text-amber-accent">{poly.pitch}</span>
                  </div>
                  <div className="text-[11px] font-medium text-ink-2">{poly.feel}</div>
                  <p className="text-xs text-muted leading-relaxed">{poly.notes}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showBuildHardware && (
        <section id="wiki-hardware" className="space-y-4 scroll-mt-20">
          <div className="space-y-0.5">
            <h2 className="text-xl font-bold text-ink">04. Plates, Keycaps &amp; Case Mounts</h2>
            <p className="text-sm text-muted">
              The exact same switch sounds muffled in one keyboard and sharp in another. Here is how hardware parts change voice and comfort.
            </p>
          </div>

          <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-ink">Plate Material Stiffness &amp; Pitch Ladder</h3>
                <p className="text-xs text-muted">Ordered from softest/deepest (#1) to firmest/brightest (#7).</p>
              </div>
              <button
                type="button"
                onClick={() => onOpenVisualGuide('plate-material')}
                className="text-xs font-medium text-amber-tint hover:underline flex items-center gap-1 shrink-0"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                Plate Stiffness Demo
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-line text-[11px] text-muted">
                    <th className="py-2 pr-3 font-semibold">Plate Material</th>
                    <th className="py-2 pr-3 font-semibold">Stiffness</th>
                    <th className="py-2 pr-3 font-semibold">Sound Pitch</th>
                    <th className="py-2 font-semibold">Ideal Pairing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {WIKI_PLATE_LADDER.map((row) => (
                    <tr key={row.material}>
                      <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap">{row.material}</td>
                      <td className="py-2.5 pr-3 font-mono text-amber-accent whitespace-nowrap">{row.stiffness}</td>
                      <td className="py-2.5 pr-3 text-ink-2 whitespace-nowrap">{row.pitch}</td>
                      <td className="py-2.5 text-muted">{row.bestPairing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
              <h3 className="text-sm font-bold text-ink">Case Mounting Styles</h3>
              <div className="space-y-2.5">
                {WIKI_MOUNT_STYLES.map((m) => (
                  <div key={m.mount} className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink">{m.mount}</span>
                      <span className="text-[11px] font-mono text-amber-accent">{m.flex}</span>
                    </div>
                    <p className="text-xs text-ink-2">{m.soundCharacter}</p>
                    <p className="text-[11px] text-muted">{m.watchOut}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
              <h3 className="text-sm font-bold text-ink">Keycap Plastic, Legends &amp; Height</h3>
              <div className="space-y-2.5">
                {WIKI_KEYCAP_GUIDE.map((k) => (
                  <div key={k.topic} className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink">{k.topic}</span>
                      <span className="text-[11px] text-amber-accent font-medium">{k.soundImpact}</span>
                    </div>
                    <p className="text-xs text-muted leading-relaxed">{k.comparison}</p>
                    <p className="text-[11px] text-ink-2">{k.durability}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
