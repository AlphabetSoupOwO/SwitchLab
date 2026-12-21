import { ArrowUpRight } from 'lucide-react';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { HomeCraftSvgArtwork, type CraftArtworkId } from './HomeCraftSvgArtwork';

interface CraftItem {
  id: CraftArtworkId;
  kicker: string;
  title: string;
  subtitle: string;
  topic: VisualDemoTopic;
}

const CRAFT_ITEMS: CraftItem[] = [
  {
    id: 'board',
    kicker: 'Mount & Plate · Bounce',
    title: 'Gasket Mount & Plate Acoustics',
    subtitle: 'See how flexible PC/POM plates vs rigid Brass change keystroke bounce and tone.',
    topic: 'plate-material',
  },
  {
    id: 'switch',
    kicker: 'Stem & Leaf · Cutaway',
    title: 'Inside Every Switch',
    subtitle: 'Inspect stem poles, coiled springs, and contact leaves in slow-motion.',
    topic: 'stem-pole',
  },
  {
    id: 'pefoam',
    kicker: 'Acoustic Layer · 2.3 kHz',
    title: 'PE Foam & PCB Layering',
    subtitle: 'Watch a 0.5mm foam sheet filter harsh lows into a bouncy 2.3 kHz pop.',
    topic: 'pe-foam',
  },
  {
    id: 'lube',
    kicker: 'Friction & Glide · PTFE',
    title: 'Krytox 205g0 Hand-Lubing',
    subtitle: 'Compare dry plastic rail friction against a thin PTFE grease coating.',
    topic: 'lube',
  },
];

export function HomeCraftGallery({ onOpenVisualGuide }: { onOpenVisualGuide: (topic: VisualDemoTopic) => void }) {
  return (
    <section className="space-y-5">
      <div className="space-y-1 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-amber-accent">Interactive Hardware Walkthroughs</span>
          <span
            title="Walkthrough animations and audio comparisons are deterministic physical-DSP simulations, not studio mic recordings."
            className="font-mono text-[10px] text-subtle border border-line rounded px-1.5 py-0.5 whitespace-nowrap"
          >
            Simulated · Physical DSP
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-ink">See What Changes the Sound</h2>
        <p className="text-sm text-muted leading-relaxed">
          Launch any animated demo below to watch and hear modeled acoustic changes across mounts, plates, foam, and lube.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {CRAFT_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenVisualGuide(item.topic)}
            className="group virtual-card-contain text-left bg-surface border border-line hover:border-amber-mid rounded-xl overflow-hidden studio-card transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-amber-accent flex flex-col min-w-0"
          >
            <div className="relative w-full aspect-[16/10] bg-canvas studio-grid-bg border-b border-line p-2.5 flex items-center justify-center overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_50%_60%,var(--studio-amber-soft),transparent_72%)] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
              />
              <div className="relative w-full h-full">
                <HomeCraftSvgArtwork id={item.id} />
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-subtle tracking-tight">
                  {item.kicker}
                </div>
                <h3 className="text-sm font-semibold text-ink group-hover:text-amber-accent transition-colors duration-150 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-muted leading-relaxed">{item.subtitle}</p>
              </div>

              <div className="pt-2.5 border-t border-line-soft flex items-center justify-between text-[11px] font-medium text-ink-3 group-hover:text-amber-accent transition-colors duration-150">
                <span>Open interactive demo</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
