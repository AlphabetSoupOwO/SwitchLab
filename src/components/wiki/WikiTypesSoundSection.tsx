import { AudioLines, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../../data/switches';
import { WIKI_KEYSTROKE_PHASES, WIKI_SOUND_WORDS, WIKI_SWITCH_TYPES } from '../../data/wikiData';
import type { SwitchProfile } from '../../types/switch';
import { SwitchGlyph } from '../SwitchGlyph';

export function WikiTypesSoundSection({ switches }: { switches: SwitchProfile[] }) {
  return (
    <section id="wiki-switch-types" className="space-y-4 scroll-mt-20">
      <div className="space-y-0.5">
        <h2 className="text-xl font-bold text-ink">02. Feel, Phases &amp; Sound</h2>
        <p className="text-sm text-muted leading-relaxed">
          Every switch sits in 1 of 4 feel families and produces sound across 4 distinct stroke phases. Tap <strong className="text-ink">Hear 1 Key</strong> or <strong className="text-ink">Hear Typing</strong> on any card.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {WIKI_SWITCH_TYPES.map((item) => {
          const sw = switches.find((s) => s.id === item.switchId) || switches[0];
          return (
            <article key={item.type} className="bg-surface border border-line rounded-xl p-4 flex flex-col justify-between gap-3 studio-card">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-canvas border border-line shrink-0">
                  <SwitchGlyph sw={sw} size={42} detailed={false} />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-medium text-amber-accent">{item.analogy}</div>
                  <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{item.summary}</p>
                  <div className="text-[11px] text-ink-2 pt-0.5">Best for: {item.bestFor}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-line-soft">
                <span className="text-[11px] text-subtle">Example: <span className="text-ink-2 font-medium">{sw.name}</span></span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => acousticEngine.playAuditionCycle(sw, DEFAULT_MOD_RACK, sw.providers[0])}
                    className="px-3 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:border-amber-accent flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hear 1 Key
                  </button>
                  <button
                    type="button"
                    onClick={() => acousticEngine.playTypingBurst(sw, DEFAULT_MOD_RACK, sw.providers[0])}
                    className="px-2.5 py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-muted hover:text-ink flex items-center gap-1 whitespace-nowrap"
                  >
                    <AudioLines className="w-3.5 h-3.5" />
                    Hear Typing
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-ink">Inside One Keystroke: The 4 Sound Phases</h3>
          <p className="text-xs text-muted">Most key noise happens at Bottom-Out (hitting floor) and Top-Out (returning up)—not when the key registers.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {WIKI_KEYSTROKE_PHASES.map((p) => (
            <div key={p.phase} className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink">{p.phase}</span>
                <span className="text-[11px] font-mono text-amber-accent">{p.travelRange}</span>
              </div>
              <p className="text-xs text-muted leading-snug">{p.whatHappens}</p>
              <p className="text-[11px] text-ink-2 leading-snug">{p.soundRole}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 text-xs">
          <div className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
            <div className="font-bold text-ink">Clicky Subtypes: Click-Jacket vs. Click-Bar</div>
            <p className="text-muted leading-relaxed">
              Classic <strong className="text-ink-2">Click-Jackets</strong> (MX Blue) rattle a plastic collar down and back up; modern <strong className="text-amber-accent">Click-Bars</strong> (Kailh Box Jade) flick a crisp steel wire for a tighter, cleaner double snap.
            </p>
          </div>
          <div className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
            <div className="font-bold text-ink">Tactile Bump Shapes: D-Bump vs. P-Bump</div>
            <p className="text-muted leading-relaxed">
              <strong className="text-amber-accent">D-Bumps</strong> (Boba U4T, Holy Panda) start rounded right at the very top with zero pre-travel; <strong className="text-ink-2">P-Bumps</strong> glide slightly before a brisk mid-stroke snap.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-ink">Keyboard Sound Words Translated</h3>
          <p className="text-xs text-muted">People online use playful words for pitch and texture—here is what each word sounds like in everyday life.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {WIKI_SOUND_WORDS.map((word) => {
            const example = switches.find((s) => s.soundProfile === word.id) || switches[0];
            return (
              <div key={word.id} className="p-3 rounded-lg bg-canvas border border-line-soft flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">{word.title}</span>
                    <button
                      type="button"
                      onClick={() => acousticEngine.playTypingBurst(example, DEFAULT_MOD_RACK, example.providers[0])}
                      className="px-2 py-1 rounded border border-amber-mid bg-amber-soft text-[11px] font-medium text-amber-tint flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3" /> Hear
                    </button>
                  </div>
                  <div className="text-[11px] font-medium text-amber-accent">Sounds like: {word.soundsLike}</div>
                  <p className="text-xs text-muted leading-relaxed">{word.meaning}</p>
                </div>
                <div className="text-[11px] text-subtle truncate">Example: {example.name}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
