import { ArrowRight, BookOpen, GitCompare, Keyboard, Layers } from 'lucide-react';
import type { ActiveTab } from '../AppHeader';

interface CapabilityItem {
  tab: ActiveTab;
  title: string;
  whatItDoes: string;
  expectNote: string;
  action: string;
  icon: typeof Layers;
}

const CAPABILITIES: CapabilityItem[] = [
  {
    tab: 'repository',
    title: 'Float & Glide Repository',
    whatItDoes: 'Scroll smoothly through hundreds of cataloged switches with virtualized rendering.',
    expectNote: 'Click any switch to glide open live stem visuals, Modulator sliders, force curves, and 8-axis ratings.',
    action: 'Open Catalog',
    icon: Layers,
  },
  {
    tab: 'compare',
    title: 'Same-Source Compare Lab',
    whatItDoes: 'Load 2 to 6 switches side-by-side and switch rapidly with keys 1–6 or Blind Ear Test.',
    expectNote: 'Lock shared recording rigs for fair acoustic comparison, or overlay force curves and FFT spectrums.',
    action: 'Compare Switches',
    icon: GitCompare,
  },
  {
    tab: 'playground',
    title: 'Typing Playground & Games',
    whatItDoes: 'Type on a live mechanical key deck with your real keyboard or hands-free Auto-Type.',
    expectNote: 'Includes Switchle (daily audio puzzle), polyphonic Beatmaker sequencer, and ambient room soundscapes.',
    action: 'Open Playground',
    icon: Keyboard,
  },
  {
    tab: 'wiki',
    title: 'Beginner Wiki & Visual Demos',
    whatItDoes: 'Learn every keyboard term—from thock and clack to Krytox lube and gasket mounts.',
    expectNote: 'Plain-English chapters with playable keystroke examples and 9 animated hardware walkthroughs.',
    action: 'Read the Wiki',
    icon: BookOpen,
  },
];

export function HomeCapabilitiesGrid({ onNavigate }: { onNavigate: (tab: ActiveTab) => void }) {
  return (
    <section className="space-y-4">
      <div className="space-y-1 max-w-2xl">
        <div className="text-xs font-medium text-amber-accent">What SwitchLab Does</div>
        <h2 className="text-xl sm:text-2xl font-bold text-ink">What to Expect Inside the Studio</h2>
        <p className="text-sm text-muted leading-relaxed">
          Every workspace stays clean until you ask for deeper tools—start with a guided quiz, compare two builds by ear, or dive straight into the catalog.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CAPABILITIES.map((cap) => {
          const Icon = cap.icon;
          return (
            <button
              key={cap.tab}
              type="button"
              onClick={() => onNavigate(cap.tab)}
              className="group text-left bg-surface border border-line hover:border-line-strong rounded-xl p-5 flex flex-col justify-between gap-4 studio-card transition-colors min-w-0"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-canvas border border-line flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-amber-accent" />
                  </div>
                  <h3 className="text-base font-bold text-ink group-hover:text-amber-accent transition-colors">{cap.title}</h3>
                </div>
                <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">{cap.whatItDoes}</p>
                <p className="text-xs text-muted leading-relaxed">{cap.expectNote}</p>
              </div>
              <span className="text-xs font-medium text-ink-2 group-hover:text-amber-accent flex items-center gap-1 transition-colors">
                {cap.action}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
