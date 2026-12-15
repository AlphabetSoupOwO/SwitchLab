import { useEffect, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { FeatureVisualDemo, type VisualDemoTopic } from './FeatureVisualDemos';

interface VisualGuideDrawerProps {
  open: boolean;
  initialTopic?: VisualDemoTopic;
  onClose: () => void;
}

const TOPICS: Array<{ id: VisualDemoTopic; label: string }> = [
  { id: 'pe-foam', label: 'PE Foam Mod' },
  { id: 'lube', label: 'Krytox 205g0 Lube' },
  { id: 'tape-case', label: 'Tape & Case Foam' },
  { id: 'plate-material', label: 'Plate Stiffness' },
  { id: 'switch-film', label: 'Switch Films' },
  { id: 'stem-pole', label: 'Stem Pole & Silent' },
  { id: 'force-curve', label: 'Force Curves' },
  { id: 'phases', label: '4 Acoustic Phases' },
  { id: 'same-source', label: 'Same-Source Matching' },
];

export function VisualGuideDrawer({
  open,
  initialTopic = 'pe-foam',
  onClose,
}: VisualGuideDrawerProps) {
  const [topic, setTopic] = useState<VisualDemoTopic>(initialTopic);

  useEffect(() => {
    if (open) setTopic(initialTopic);
  }, [open, initialTopic]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 bg-black/55 dark:bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Acoustic Visual Guides"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] sm:max-h-[88vh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-lg flex flex-col overflow-hidden shadow-2xl min-w-0">
        <div className="sm:hidden w-10 h-1 rounded-full bg-subtle/40 mx-auto mt-2.5 shrink-0" aria-hidden="true" />
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line flex items-center justify-between gap-3 shrink-0 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-4 h-4 text-amber-accent shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-ink">Interactive Feature Visual Demos</h2>
              <p className="text-xs text-muted leading-snug">
                Watch the auto-animation or tap any toggle and sound button to test how each mod works.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close visual guides"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-muted hover:text-ink shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 pt-3 pb-2 flex flex-wrap items-center gap-1.5 border-b border-line-soft shrink-0 min-w-0">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              className={`px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                topic === t.id
                  ? 'border-amber-accent bg-amber-soft text-amber-tint font-semibold'
                  : 'border-line bg-canvas text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] min-w-0">
          <FeatureVisualDemo key={topic} topic={topic} />
        </div>
      </div>
    </div>
  );
}
