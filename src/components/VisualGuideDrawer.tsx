import { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { FeatureVisualDemo, type VisualDemoTopic } from './FeatureVisualDemos';

interface VisualGuideDrawerProps {
  open: boolean;
  initialTopic?: VisualDemoTopic;
  onClose: () => void;
}

const TOPICS: Array<{ id: VisualDemoTopic; label: string }> = [
  { id: 'pe-foam', label: 'PE Foam' },
  { id: 'lube', label: '205g0 Lube' },
  { id: 'tape-case', label: 'Tape & Foam' },
  { id: 'plate-material', label: 'Plate Flex' },
  { id: 'switch-film', label: 'Switch Films' },
  { id: 'stem-pole', label: 'Stem Pole' },
  { id: 'force-curve', label: 'Force Curves' },
  { id: 'phases', label: '4 Phases' },
  { id: 'same-source', label: 'Same-Source' },
];

function normalizeTopic(t: VisualDemoTopic): VisualDemoTopic {
  return t === 'plate-keycap' ? 'plate-material' : t;
}

export function VisualGuideDrawer({
  open,
  initialTopic = 'pe-foam',
  onClose,
}: VisualGuideDrawerProps) {
  const [topic, setTopic] = useState<VisualDemoTopic>(() => normalizeTopic(initialTopic));

  useEffect(() => {
    if (open) setTopic(normalizeTopic(initialTopic));
  }, [open, initialTopic]);

  const currentIdx = Math.max(0, TOPICS.findIndex((t) => t.id === topic));

  const stepTopic = (delta: -1 | 1) => {
    const next = (currentIdx + delta + TOPICS.length) % TOPICS.length;
    setTopic(TOPICS[next].id);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setTopic(TOPICS[(currentIdx + 1) % TOPICS.length].id);
      else if (e.key === 'ArrowLeft') setTopic(TOPICS[(currentIdx - 1 + TOPICS.length) % TOPICS.length].id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, currentIdx]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-0 z-50 isolate bg-black/72 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Acoustic Visual Guides"
    >
      <div className="relative w-full max-w-[920px] max-h-[95dvh] sm:max-h-[90vh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden studio-float-shadow glow-border-focal min-w-0">
        <div className="sm:hidden w-9 h-1 rounded-full bg-subtle/40 mx-auto mt-1.5 shrink-0" aria-hidden="true" />

        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-line flex items-center justify-between gap-3 shrink-0 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-soft border border-amber-mid flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-amber-accent" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-ink leading-tight">Interactive Visual Demos</h2>
              <p className="text-xs text-muted leading-snug line-clamp-1 sm:line-clamp-none">
                Watch each mod move in real time, toggle states, and hear the acoustic change.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => stepTopic(-1)}
              aria-label="Previous demo"
              className="w-9 h-9 rounded-lg border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-[11px] text-muted tabular-nums px-1.5 whitespace-nowrap">
              {currentIdx + 1} / {TOPICS.length}
            </span>
            <button
              type="button"
              onClick={() => stepTopic(1)}
              aria-label="Next demo"
              className="w-9 h-9 rounded-lg border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close visual guides"
              className="w-9 h-9 ml-1 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-canvas transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-2.5 flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible border-b border-line-soft shrink-0 min-w-0">
          {TOPICS.map((t, i) => {
            const active = topic === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(t.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  active
                    ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                    : 'border-line bg-canvas text-muted hover:text-ink hover:border-line-strong'
                }`}
              >
                <span className={`font-mono text-[9.5px] tabular-nums ${active ? 'text-amber-accent' : 'text-subtle'}`}>
                  {i + 1}
                </span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] min-w-0">
          <FeatureVisualDemo key={topic} topic={topic} />
        </div>
      </div>
    </div>
  );
}
