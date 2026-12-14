import { AudioLines, HelpCircle, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../../data/switches';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { SwitchProfile, SwitchType } from '../../types/switch';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { SwitchGlyph } from '../SwitchGlyph';
import { SWITCH_TYPE_GUIDE } from './homeData';

const TYPE_ACCENT: Record<SwitchType, { text: string; strokeLight: string; strokeDark: string }> = {
  linear: { text: 'text-amber-accent', strokeLight: '#B45309', strokeDark: '#F59E0B' },
  tactile: { text: 'text-cyan-accent', strokeLight: '#0E7490', strokeDark: '#06B6D4' },
  clicky: { text: 'text-emerald-accent', strokeLight: '#047857', strokeDark: '#34D399' },
  silent: { text: 'text-indigo-accent', strokeLight: '#4338CA', strokeDark: '#A5B4FC' },
};

export function HomeSwitchTypesGrid({
  switches,
  onAudition,
  onOpenVisualGuide,
}: {
  switches: SwitchProfile[];
  onAudition: (sw: SwitchProfile) => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}) {
  const isDark = useIsDarkTheme();

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-mono text-cyan-accent font-semibold">SWITCH BASICS</div>
          <h2 className="text-2xl font-bold text-ink">The 4 Mechanical Switch Types</h2>
          <p className="text-sm text-muted leading-relaxed">
            Every switch pairs a moving stem with a spring and metal contact leaf. Stem shape and silicone dampeners decide how your keyboard feels and sounds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button type="button" onClick={() => onOpenVisualGuide('stem-pole')} className="text-xs font-medium text-indigo-accent hover:opacity-80 flex items-center gap-1.5 whitespace-nowrap">
            <HelpCircle className="w-3.5 h-3.5" />
            Stem Pole &amp; Silent
          </button>
          <button type="button" onClick={() => onOpenVisualGuide('force-curve')} className="text-xs font-medium text-cyan-accent hover:opacity-80 flex items-center gap-1.5 whitespace-nowrap">
            <HelpCircle className="w-3.5 h-3.5" />
            How Force Curves Work
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {SWITCH_TYPE_GUIDE.map((item) => {
          const sampleSw = switches.find((s) => s.id === item.switchId) || switches[0];
          const accent = TYPE_ACCENT[item.type];
          const stroke = isDark ? accent.strokeDark : accent.strokeLight;
          return (
            <article key={item.type} className="bg-surface border border-line rounded-lg p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-6 studio-card min-w-0">
              <div className="flex items-start justify-between gap-4 sm:gap-5">
                <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                  <div className="p-2 sm:p-2.5 rounded-lg bg-canvas border border-line shrink-0">
                    <SwitchGlyph sw={sampleSw} size={52} detailed />
                  </div>
                  <div className="space-y-1 sm:space-y-1.5 min-w-0">
                    <h3 className="text-base sm:text-lg font-semibold text-ink">{item.title}</h3>
                    <div className={`text-xs font-medium ${accent.text}`}>{item.feel}</div>
                    <p className="text-xs sm:text-sm text-muted leading-relaxed">{item.summary}</p>
                  </div>
                </div>
                <svg viewBox="0 0 80 32" className="w-20 h-8 shrink-0 hidden sm:block" aria-hidden="true">
                  <line x1="6" y1="27" x2="74" y2="27" stroke="var(--studio-border-strong)" />
                  <path d={item.curvePath} fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-3.5 sm:pt-4 border-t border-line">
                <span className="text-xs text-subtle leading-snug">Example: <span className="text-ink-3 font-medium">{sampleSw.name}</span></span>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => onAudition(sampleSw)} className="flex-1 sm:flex-initial py-2 sm:py-1.5 px-3 text-xs font-semibold rounded bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#92400E] dark:hover:bg-[#FBBF24] flex items-center justify-center gap-1.5 whitespace-nowrap">
                    <Volume2 className="w-3.5 h-3.5" /> Hear Key
                  </button>
                  <button type="button" onClick={() => acousticEngine.playTypingBurst(sampleSw, DEFAULT_MOD_RACK)} className="flex-1 sm:flex-initial py-2 sm:py-1.5 px-3 text-xs font-medium rounded border border-line-strong bg-canvas text-ink hover:border-[#0E7490] dark:hover:border-[#06B6D4] flex items-center justify-center gap-1.5 whitespace-nowrap">
                    <AudioLines className="w-3.5 h-3.5 text-cyan-accent" /> Burst
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
