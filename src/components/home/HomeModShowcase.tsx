import { useState } from 'react';
import { AudioLines, BookOpen } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { BUILT_IN_MOD_PRESETS } from '../../data/switches';
import type { SwitchProfile } from '../../types/switch';
import { FeatureVisualDemo, type VisualDemoTopic } from '../FeatureVisualDemos';
import { MOD_DEMO_TOPICS } from './homeData';

export function HomeModShowcase({
  switches,
  onOpenVisualGuide,
}: {
  switches: SwitchProfile[];
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}) {
  const [activeModDemoIdx, setActiveModDemoIdx] = useState(1);
  const modDemoSwitch = switches.find((s) => s.id === 'cherry-mx-black-hyperglide') || switches[0];
  const activeModTopic = MOD_DEMO_TOPICS[activeModDemoIdx] || MOD_DEMO_TOPICS[0];
  const activeModPreset = BUILT_IN_MOD_PRESETS[activeModTopic.presetIndex] || BUILT_IN_MOD_PRESETS[0];

  return (
    <section className="space-y-6">
      <div className="space-y-1 max-w-2xl">
        <div className="text-xs font-mono text-amber-accent font-semibold">LIVE MOD DEMO</div>
        <h2 className="text-2xl font-bold text-ink">Same Switch, Completely Different Sound</h2>
        <p className="text-sm text-muted leading-relaxed">
          Pick a keyboard mod on the left to watch the live animation and hear how foam, lube, tape, and plate materials transform {modDemoSwitch.name}.
        </p>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch studio-card">
        <div className="lg:col-span-5 flex flex-col justify-between gap-2 lg:gap-0 lg:divide-y lg:divide-line min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-0 lg:divide-y lg:divide-line">
            {MOD_DEMO_TOPICS.map((demo, idx) => {
              const preset = BUILT_IN_MOD_PRESETS[demo.presetIndex];
              const isActive = activeModDemoIdx === idx;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setActiveModDemoIdx(idx);
                    acousticEngine.playTypingBurst(modDemoSwitch, preset.mods);
                  }}
                  className={`w-full py-3 px-3.5 sm:py-4 sm:px-4 text-left flex items-center justify-between gap-3 transition-colors rounded-md lg:rounded-none border lg:border-0 ${isActive ? 'bg-amber-soft border-[#B45309]/40 text-ink' : 'border-line-soft text-muted hover:text-ink hover:bg-surface-active/60'}`}
                >
                  <div className="min-w-0">
                    <div className={`text-sm font-semibold leading-snug ${isActive ? 'text-amber-accent' : 'text-ink'}`}>{demo.label}</div>
                    <div className="text-xs text-subtle mt-0.5 leading-snug">{demo.shortTag}</div>
                  </div>
                  <AudioLines className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-accent' : 'text-subtle'}`} />
                </button>
              );
            })}
          </div>

          <div className="pt-4 mt-2 border-t border-line space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 text-xs font-mono tabular-nums">
              <div><span className="text-subtle block mb-0.5">PE FOAM</span><span className="text-ink font-semibold">{activeModPreset.mods.peFoam}%</span></div>
              <div><span className="text-subtle block mb-0.5">205G0 LUBE</span><span className="text-ink font-semibold">{activeModPreset.mods.lube205g0}%</span></div>
              <div><span className="text-subtle block mb-0.5">TAPE MOD</span><span className="text-ink font-semibold">{activeModPreset.mods.tapeMod} Layers</span></div>
              <div><span className="text-subtle block mb-0.5">PLATE</span><span className="text-cyan-accent font-semibold uppercase">{activeModPreset.mods.plateMaterial}</span></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => acousticEngine.playTypingBurst(modDemoSwitch, activeModPreset.mods)} className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#92400E] dark:hover:bg-[#FBBF24] flex items-center gap-1.5">
                <AudioLines className="w-3.5 h-3.5" /> Hear {activeModTopic.label}
              </button>
              <button type="button" onClick={() => onOpenVisualGuide(activeModTopic.visualTopic)} className="px-3.5 py-2 text-xs font-medium rounded-md border border-line-strong bg-canvas text-ink-2 hover:border-[#0E7490] dark:hover:border-[#06B6D4] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-cyan-accent" /> All 9 Demos
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-canvas border border-line rounded-lg p-3.5 sm:p-5 flex flex-col justify-between gap-4 min-w-0 overflow-hidden">
          <div className="space-y-1">
            <div className="text-xs font-mono text-cyan-accent font-medium">{activeModTopic.shortTag}</div>
            <h3 className="text-base sm:text-lg font-bold text-ink">{activeModTopic.label}</h3>
            <p className="text-xs text-muted leading-relaxed">{activeModTopic.whatItDoes}</p>
          </div>
          <div className="p-2.5 sm:p-3 rounded-md bg-surface border border-line min-w-0 overflow-hidden">
            <FeatureVisualDemo key={activeModTopic.visualTopic} topic={activeModTopic.visualTopic} />
          </div>
        </div>
      </div>
    </section>
  );
}
