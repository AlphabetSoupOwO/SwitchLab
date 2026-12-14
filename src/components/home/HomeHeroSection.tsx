import { useState } from 'react';
import { ArrowRight, AudioLines, Compass, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../../data/switches';
import type { AcousticPhase, SwitchProfile } from '../../types/switch';
import { SwitchStemVisualizer } from '../SwitchStemVisualizer';
import { FEATURED_IDS } from './homeData';

interface HomeHeroSectionProps {
  switches: SwitchProfile[];
  currentPhase: AcousticPhase;
  onAudition: (sw: SwitchProfile) => void;
  onStemDown: (sw: SwitchProfile) => void;
  onStemUp: (sw: SwitchProfile) => void;
  onNavigate: (tab: 'repository' | 'quiz') => void;
}

export function HomeHeroSection({ switches, currentPhase, onAudition, onStemDown, onStemUp, onNavigate }: HomeHeroSectionProps) {
  const featuredList = FEATURED_IDS.map((id) => switches.find((s) => s.id === id)).filter((s): s is SwitchProfile => Boolean(s));
  const [previewIdx, setPreviewIdx] = useState(0);
  const previewSwitch = featuredList[previewIdx] || switches[0];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
      <div className="lg:col-span-7 flex flex-col justify-between bg-surface border border-line rounded-lg p-4 min-[400px]:p-5 sm:p-8 space-y-5 sm:space-y-6 studio-card min-w-0">
        <div className="space-y-2.5 sm:space-y-3">
          <div className="text-xs font-mono text-amber-accent font-medium">Mechanical Switch Repository &amp; Acoustic Lab</div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-ink leading-[1.15]">
            Hear every mechanical switch before you build.
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed max-w-xl">
            Compare switches from shared recording rigs, translate weights against a familiar keyboard, and test mods like gasket mounting, springs, and lube in real time.
          </p>
        </div>

        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="px-5 py-3 sm:py-2.5 text-sm font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#92400E] dark:hover:bg-[#FBBF24] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Compass className="w-4 h-4 shrink-0" />
              Find Your Switch Quiz
            </button>
            <button
              type="button"
              onClick={() => onNavigate('repository')}
              className="px-5 py-3 sm:py-2.5 text-sm font-medium rounded-md border border-line-strong bg-canvas text-ink hover:border-[#0E7490] dark:hover:border-[#06B6D4] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              Explore Repository
              <ArrowRight className="w-4 h-4 text-cyan-accent shrink-0" />
            </button>
          </div>

          <div className="pt-4 border-t border-line grid grid-cols-3 gap-2.5 sm:gap-6 text-xs">
            <div className="min-w-0"><div className="font-mono text-base min-[380px]:text-lg sm:text-xl font-semibold text-ink tabular-nums">{switches.length}+</div><div className="text-muted mt-0.5 truncate">Cataloged</div></div>
            <div className="min-w-0"><div className="font-mono text-base min-[380px]:text-lg sm:text-xl font-semibold text-amber-accent tabular-nums">10 Mods</div><div className="text-muted mt-0.5 truncate">Mount &amp; DSP</div></div>
            <div className="min-w-0"><div className="font-mono text-base min-[380px]:text-lg sm:text-xl font-semibold text-emerald-accent tabular-nums">Live FFT</div><div className="text-muted mt-0.5 truncate">A/B compare</div></div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-surface border border-line rounded-lg p-4 sm:p-7 flex flex-col justify-between gap-4 sm:gap-5 studio-card min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-xs text-muted">Quick Sound Preview</div>
            <h2 className="text-base font-semibold text-ink mt-0.5 truncate">{previewSwitch.name}</h2>
          </div>
          <div className="grid grid-cols-2 min-[380px]:grid-cols-4 sm:flex items-center gap-1 p-1 rounded bg-canvas border border-line shrink-0">
            {featuredList.map((sw, idx) => (
              <button
                key={sw.id}
                type="button"
                onClick={() => {
                  setPreviewIdx(idx);
                  onAudition(sw);
                }}
                className={`px-2 py-1.5 sm:py-1 text-xs rounded capitalize transition-colors whitespace-nowrap text-center ${previewIdx === idx ? 'bg-panel text-amber-accent font-semibold' : 'text-muted hover:text-ink'}`}
              >
                {sw.type}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <SwitchStemVisualizer sw={previewSwitch} phase={currentPhase} onPressDown={() => onStemDown(previewSwitch)} onPressUp={() => onStemUp(previewSwitch)} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <span className="text-xs text-muted">{previewSwitch.brand} · {previewSwitch.bottomOutForce}gf</span>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => acousticEngine.playTypingBurst(previewSwitch, DEFAULT_MOD_RACK)} className="px-3 py-2 sm:py-1.5 text-xs font-medium rounded border border-line-strong bg-canvas text-ink-2 hover:border-[#0E7490] dark:hover:border-[#06B6D4] flex items-center gap-1 whitespace-nowrap">
              <AudioLines className="w-3.5 h-3.5 text-cyan-accent" /> Burst
            </button>
            <button type="button" onClick={() => onAudition(previewSwitch)} className="px-3.5 py-2 sm:py-1.5 text-xs font-semibold rounded bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#92400E] dark:hover:bg-[#FBBF24] flex items-center gap-1.5 whitespace-nowrap">
              <Volume2 className="w-3.5 h-3.5" /> Play Key
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
