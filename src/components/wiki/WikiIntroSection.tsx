import { Keyboard, Layers, Sparkles } from 'lucide-react';
import { WIKI_TERMS } from '../../data/wikiData';
import { WIKI_BOARD_SIZES } from '../../data/wikiHardwareData';
import type { VisualDemoTopic } from '../FeatureVisualDemos';

export function WikiIntroSection({ onOpenVisualGuide }: { onOpenVisualGuide: (topic: VisualDemoTopic) => void }) {
  const introCards = WIKI_TERMS.filter((t) => t.chapter === 'start-here');

  return (
    <section id="wiki-start-here" className="space-y-4 scroll-mt-20">
      <div className="space-y-0.5">
        <h2 className="text-xl font-bold text-ink">01. Start Here &amp; Anatomy</h2>
        <p className="text-sm text-muted">What makes a mechanical keyboard different from a normal laptop keyboard—plus board layers and sizes.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <article className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-2 studio-card">
          <div className="text-xs font-semibold text-muted flex items-center gap-1.5">
            <Keyboard className="w-3.5 h-3.5 text-muted shrink-0" />
            <span>Regular Laptop / Office Keyboard</span>
          </div>
          <h3 className="text-sm font-bold text-ink">One Flat Rubber Sheet Under Everything</h3>
          <p className="text-xs text-muted leading-relaxed">
            Most standard keyboards place a single rubber mat beneath all keys. Every key feels the same—usually soft or flat—and wears out all at once.
          </p>
        </article>

        <article className="bg-surface border border-amber-mid rounded-xl p-4 sm:p-5 space-y-2 studio-card">
          <div className="text-xs font-semibold text-amber-accent flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Mechanical Keyboard</span>
          </div>
          <h3 className="text-sm font-bold text-ink">Every Key Gets Its Own Tiny Spring Button</h3>
          <p className="text-xs text-muted leading-relaxed">
            Each key sits on a separate replaceable <strong className="text-ink">switch</strong>. You choose whether keys glide smoothly, gently bump, click like a pen, or stay whisper quiet.
          </p>
        </article>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          <span>The Layer Stack (Top to Bottom)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
            <div className="text-xs font-bold text-ink">1. Keycap (Top)</div>
            <p className="text-xs text-muted leading-relaxed">The sculpted plastic cap your fingers touch. Tall or thick caps deepen the acoustic pitch.</p>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
            <div className="text-xs font-bold text-amber-accent">2. Switch &amp; Plate (Middle)</div>
            <p className="text-xs text-muted leading-relaxed">The spring-loaded switch snaps into a supportive plate that controls flex and brightness.</p>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
            <div className="text-xs font-bold text-ink">3. PCB &amp; Case (Base)</div>
            <p className="text-xs text-muted leading-relaxed">The circuit board + spacebar wires sit inside an outer shell whose internal air shapes echo.</p>
          </div>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <h3 className="text-sm font-bold text-ink">Common Keyboard Sizes Explained</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {WIKI_BOARD_SIZES.map((b) => (
            <div key={b.size} className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
              <div className="text-xs font-bold text-ink">{b.size}</div>
              <div className="text-[11px] font-mono text-amber-accent">{b.keyCount}</div>
              <p className="text-[11px] text-muted leading-snug">{b.whatChanges}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {introCards.map((entry) => (
          <article key={entry.id} className="bg-surface border border-line rounded-xl p-4 flex flex-col justify-between gap-2.5 studio-card">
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
                  className="text-xs font-medium text-amber-tint hover:underline"
                >
                  {entry.demoLabel} →
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
