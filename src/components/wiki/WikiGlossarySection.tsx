import { PlayCircle } from 'lucide-react';
import type { WikiChapterMeta, WikiTermEntry } from '../../data/wikiData';
import type { VisualDemoTopic } from '../FeatureVisualDemos';

export function WikiGlossarySection({
  chapter,
  entries,
  onOpenVisualGuide,
}: {
  chapter: WikiChapterMeta;
  entries: WikiTermEntry[];
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}) {
  if (entries.length === 0) return null;

  return (
    <section id={`wiki-${chapter.id}`} className="space-y-3.5 scroll-mt-20">
      <div className="space-y-0.5">
        <h2 className="text-xl font-bold text-ink">{chapter.title}</h2>
        <p className="text-sm text-muted">{chapter.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {entries.map((entry) => (
          <article key={entry.id} className="bg-surface border border-line rounded-xl p-4 flex flex-col justify-between gap-3 studio-card">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-ink leading-snug">{entry.title}</h3>
              <p className="text-xs font-medium text-amber-accent leading-snug">{entry.ruleOfThumb}</p>
              <p className="text-xs text-muted leading-relaxed">{entry.detail}</p>
            </div>
            {entry.demoTopic && (
              <div className="pt-2 border-t border-line-soft">
                <button
                  type="button"
                  onClick={() => onOpenVisualGuide(entry.demoTopic!)}
                  className="text-xs font-medium text-amber-tint hover:underline flex items-center gap-1.5 py-1"
                >
                  <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{entry.demoLabel || 'Open Visual Demo'}</span>
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
