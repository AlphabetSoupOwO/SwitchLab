import { ArrowUpRight } from 'lucide-react';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { HomeCraftSvgArtwork, type CraftArtworkId } from './HomeCraftSvgArtwork';

interface CraftItem {
  id: CraftArtworkId;
  title: string;
  subtitle: string;
  topic: VisualDemoTopic;
  accentClass: string;
  wide?: boolean;
}

const CRAFT_ITEMS: CraftItem[] = [
  {
    id: 'board',
    title: 'Gasket Mount & Plate Acoustics',
    subtitle: 'See how flexible PC/POM plates vs rigid Brass change keystroke bounce and tone.',
    topic: 'plate-material',
    accentClass: 'text-amber-accent',
    wide: true,
  },
  {
    id: 'switch',
    title: 'Inside Every Switch',
    subtitle: 'Inspect stem poles, coiled springs, and contact leaves in slow-motion.',
    topic: 'stem-pole',
    accentClass: 'text-cyan-accent',
  },
  {
    id: 'pefoam',
    title: 'PE Foam & PCB Layering',
    subtitle: 'Watch a 0.5mm foam sheet filter harsh lows into a bouncy 2.3 kHz pop.',
    topic: 'pe-foam',
    accentClass: 'text-emerald-accent',
  },
  {
    id: 'lube',
    title: 'Krytox 205g0 Hand-Lubing',
    subtitle: 'Compare dry plastic rail friction against a thin PTFE grease coating.',
    topic: 'lube',
    accentClass: 'text-indigo-accent',
  },
];

function CraftImageCard({ item, onOpenVisualGuide }: { item: CraftItem; onOpenVisualGuide: (topic: VisualDemoTopic) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpenVisualGuide(item.topic)}
      className="group text-left bg-surface border border-line rounded-lg overflow-hidden studio-card hover:border-line-strong transition-colors flex flex-col min-w-0"
    >
      <div className="relative w-full overflow-hidden bg-canvas studio-grid-bg border-b border-line p-3 aspect-[16/10]">
        <div className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]">
          <HomeCraftSvgArtwork id={item.id} />
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm sm:text-base font-semibold text-ink group-hover:text-amber-accent transition-colors leading-snug">
              {item.title}
            </h3>
            <ArrowUpRight className={`w-4 h-4 shrink-0 mt-0.5 ${item.accentClass}`} />
          </div>
          <p className="text-xs text-muted leading-relaxed">{item.subtitle}</p>
        </div>
        <span className={`text-[11px] font-medium ${item.accentClass}`}>
          Open interactive demo
        </span>
      </div>
    </button>
  );
}

export function HomeCraftGallery({ onOpenVisualGuide }: { onOpenVisualGuide: (topic: VisualDemoTopic) => void }) {
  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-mono text-indigo-accent font-semibold">HARDWARE CRAFT &amp; VISUAL DEMOS</div>
          <h2 className="text-2xl font-bold text-ink">See What Changes the Sound</h2>
          <p className="text-sm text-muted leading-relaxed">
            Select any hardware element below to launch its animated acoustic walkthrough and hear the difference live.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {CRAFT_ITEMS.map((item) => (
          <CraftImageCard key={item.id} item={item} onOpenVisualGuide={onOpenVisualGuide} />
        ))}
      </div>
    </section>
  );
}
