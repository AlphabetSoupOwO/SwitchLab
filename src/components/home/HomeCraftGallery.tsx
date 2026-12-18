import { ArrowUpRight } from 'lucide-react';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { HomeCraftSvgArtwork, type CraftArtworkId } from './HomeCraftSvgArtwork';

interface CraftItem {
  id: CraftArtworkId;
  title: string;
  subtitle: string;
  topic: VisualDemoTopic;
}

const CRAFT_ITEMS: CraftItem[] = [
  {
    id: 'board',
    title: 'Gasket Mount & Plate Acoustics',
    subtitle: 'See how flexible PC/POM plates vs rigid Brass change keystroke bounce and tone.',
    topic: 'plate-material',
  },
  {
    id: 'switch',
    title: 'Inside Every Switch',
    subtitle: 'Inspect stem poles, coiled springs, and contact leaves in slow-motion.',
    topic: 'stem-pole',
  },
  {
    id: 'pefoam',
    title: 'PE Foam & PCB Layering',
    subtitle: 'Watch a 0.5mm foam sheet filter harsh lows into a bouncy 2.3 kHz pop.',
    topic: 'pe-foam',
  },
  {
    id: 'lube',
    title: 'Krytox 205g0 Hand-Lubing',
    subtitle: 'Compare dry plastic rail friction against a thin PTFE grease coating.',
    topic: 'lube',
  },
];

export function HomeCraftGallery({ onOpenVisualGuide }: { onOpenVisualGuide: (topic: VisualDemoTopic) => void }) {
  return (
    <section className="space-y-5">
      <div className="space-y-1 max-w-2xl">
        <div className="text-xs font-medium text-amber-accent">Interactive Hardware Walkthroughs</div>
        <h2 className="text-xl sm:text-2xl font-bold text-ink">See What Changes the Sound</h2>
        <p className="text-sm text-muted leading-relaxed">
          Launch any animated demo below to watch and hear how mounts, plates, foam, and lube transform a switch.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {CRAFT_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpenVisualGuide(item.topic)}
            className="group virtual-card-contain text-left bg-surface border border-line hover:border-line-strong rounded-xl overflow-hidden studio-card transition-colors flex flex-col min-w-0"
          >
            <div className="relative w-full overflow-hidden bg-canvas border-b border-line p-3 aspect-[16/10]">
              <div className="w-full h-full">
                <HomeCraftSvgArtwork id={item.id} />
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink group-hover:text-amber-accent transition-colors leading-snug">
                    {item.title}
                  </h3>
                  <ArrowUpRight className="w-4 h-4 shrink-0 mt-0.5 text-muted group-hover:text-amber-accent transition-colors" />
                </div>
                <p className="text-xs text-muted leading-relaxed">{item.subtitle}</p>
              </div>
              <span className="text-[11px] font-medium text-ink-3 group-hover:text-amber-accent transition-colors">
                Open interactive demo
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
