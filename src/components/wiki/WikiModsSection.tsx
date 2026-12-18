import { useState } from 'react';
import { AudioLines, PlayCircle } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { WIKI_MOD_AUDIO_DEMOS, WIKI_TERMS } from '../../data/wikiData';
import type { SwitchProfile } from '../../types/switch';
import type { VisualDemoTopic } from '../FeatureVisualDemos';

export function WikiModsSection({
  switches,
  onOpenVisualGuide,
}: {
  switches: SwitchProfile[];
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}) {
  const [activeModIdx, setActiveModIdx] = useState(0);
  const demoSwitch = switches.find((s) => s.id === 'cherry-mx-black-hyperglide') || switches[0];
  const modTerms = WIKI_TERMS.filter((t) => t.chapter === 'mods');

  return (
    <section id="wiki-mods" className="space-y-4 scroll-mt-20">
      <div className="space-y-0.5">
        <h2 className="text-xl font-bold text-ink">05. Hearing Mods &amp; Sound Fixes</h2>
        <p className="text-sm text-muted">
          &ldquo;Modding&rdquo; means tuning a switch, stabilizer, or case with simple foam, tape, or grease. Click any card below to hear <strong className="text-ink">{demoSwitch.name}</strong> transform live.
        </p>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-ink">Before &amp; After Sound Check (6 Mod Builds)</div>
          <span className="text-xs text-muted">Clicking any card plays a 5-key burst immediately</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {WIKI_MOD_AUDIO_DEMOS.map((preset, idx) => {
            const active = activeModIdx === idx;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setActiveModIdx(idx);
                  acousticEngine.playTypingBurst(demoSwitch, preset.mods, demoSwitch.providers[0]);
                }}
                className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2 ${
                  active
                    ? 'bg-amber-soft border-amber-mid text-ink'
                    : 'bg-canvas border-line hover:border-line-strong text-ink-2'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold ${active ? 'text-amber-tint' : 'text-ink'}`}>{preset.label}</span>
                  <AudioLines className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-accent' : 'text-muted'}`} />
                </div>
                <span className="text-[11px] text-muted leading-snug">{preset.effectHint}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {modTerms.map((entry) => (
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
