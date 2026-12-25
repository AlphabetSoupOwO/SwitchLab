import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../../data/switches';
import type { SwitchProfile } from '../../types/switch';
import { classifySwitchProvenance } from '../../utils/provenance';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchStemVisualizer } from '../SwitchStemVisualizer';
import { FEATURED_IDS } from './homeData';

interface HomeHeroSectionProps {
  switches: SwitchProfile[];
  rawCount?: number;
  quarantinedCount?: number;
  onAudition: (sw: SwitchProfile) => void;
  onStemDown: (sw: SwitchProfile) => void;
  onStemUp: (sw: SwitchProfile) => void;
  onNavigate: (tab: 'repository' | 'quiz' | 'wiki') => void;
}

export function HomeHeroSection({ switches, rawCount, quarantinedCount = 0, onAudition, onStemDown, onStemUp, onNavigate }: HomeHeroSectionProps) {
  const featuredList = useMemo(
    () => FEATURED_IDS.map((id) => switches.find((s) => s.id === id)).filter((s): s is SwitchProfile => Boolean(s)),
    [switches]
  );
  const [previewIdx, setPreviewIdx] = useState(0);
  const previewSwitch = featuredList[previewIdx] || switches[0];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
      <div className="lg:col-span-7 flex flex-col justify-between bg-surface border border-line rounded-xl p-4 sm:p-8 space-y-5 sm:space-y-6 studio-card min-w-0">
        <div className="space-y-3">
          <div className="text-xs font-medium text-amber-accent">Acoustic Switch Studio &amp; Interactive Repository</div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-ink leading-[1.14]">
            Hear, compare, and mod mechanical switches before you build.
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed max-w-xl">
            SwitchLab pairs measured &amp; modeled switch data with real-time Web Audio acoustic modeling—letting you scroll hundreds of switches, glide open live mod sliders, and compare matched recordings side by side.
          </p>
        </div>

        <div className="space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="px-5 py-3 sm:py-2.5 min-h-[44px] text-sm font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Compass className="w-4 h-4 shrink-0" />
              Find Your Switch Quiz
            </button>
            <button
              type="button"
              onClick={() => onNavigate('repository')}
              className="px-4 py-3 sm:py-2.5 min-h-[44px] text-sm font-medium rounded-lg border border-line-strong bg-canvas text-ink hover:border-amber-accent transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              Browse Repository
              <ArrowRight className="w-4 h-4 text-muted shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('wiki')}
              className="px-3 py-2.5 min-h-[40px] text-xs font-medium text-muted hover:text-ink transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-accent shrink-0" />
              New to keyboards? Read the Wiki
            </button>
          </div>

          <div className="pt-4 border-t border-line grid grid-cols-3 gap-2.5 sm:gap-6 text-[11px] sm:text-xs">
            <div
              className="min-w-0"
              title={
                quarantinedCount > 0
                  ? `${switches.length} active switches (${quarantinedCount} quarantined for dealbreakers excluded from default browsing but searchable in Repository${rawCount ? `; ${rawCount} raw entries loaded` : ''}).`
                  : rawCount && rawCount > switches.length
                    ? `${switches.length} unique deduplicated switches (${rawCount} raw entries in loaded snapshots).`
                    : `${switches.length} switches loaded.`
              }
            >
              <div className="font-mono text-base sm:text-xl font-semibold text-ink tabular-nums leading-tight">{switches.length}</div>
              <div className="text-muted mt-0.5 leading-snug">{quarantinedCount > 0 ? 'Active switches' : 'Unique switches'}</div>
            </div>
            <div className="min-w-0">
              <div className="font-mono text-base sm:text-xl font-semibold text-ink tabular-nums leading-tight">10 Mods</div>
              <div className="text-muted mt-0.5 leading-snug">Acoustic DSP</div>
            </div>
            <div className="min-w-0">
              <div className="font-mono text-base sm:text-xl font-semibold text-ink tabular-nums leading-tight">Zero Login</div>
              <div className="text-muted mt-0.5 leading-snug">Browser local</div>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-surface border border-line rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 glow-border-focal min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted">Interactive Stem Preview</span>
              {(() => {
                const prov = classifySwitchProvenance(previewSwitch);
                return (
                  <ProvenanceBadge
                    kind={prov.kind === 'measured' ? 'measured' : prov.kind}
                    label={prov.kind === 'measured' ? `${prov.label} + DSP` : 'Simulated · DSP'}
                    title={`${prov.detail} Preview keystrokes use SwitchLab Web Audio playback (not controlled lab recordings).`}
                    showIcon={false}
                  />
                );
              })()}
            </div>
            <h2 className="text-base font-semibold text-ink mt-0.5 truncate">{previewSwitch.name}</h2>
          </div>
          <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 rounded-lg bg-canvas border border-line shrink-0">
            {featuredList.map((sw, idx) => (
              <button
                key={sw.id}
                type="button"
                aria-pressed={previewIdx === idx}
                onClick={() => {
                  setPreviewIdx(idx);
                  onAudition(sw);
                }}
                className={`px-2 py-1.5 sm:py-1 text-xs rounded-md border border-transparent capitalize transition-colors duration-100 whitespace-nowrap text-center ${
                  previewIdx === idx ? 'bg-cta text-cta-ink font-semibold' : 'text-muted hover:text-ink'
                }`}
              >
                {sw.type}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <SwitchStemVisualizer sw={previewSwitch} onPressDown={() => onStemDown(previewSwitch)} onPressUp={() => onStemUp(previewSwitch)} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
          <span className="font-mono text-[11px] text-muted tabular-nums">
            {previewSwitch.brand} · {previewSwitch.bottomOutForce}gf · {previewSwitch.totalTravel.toFixed(1)}mm
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => acousticEngine.playTypingBurst(previewSwitch, DEFAULT_MOD_RACK)}
              className="px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-canvas text-ink-2 hover:border-amber-accent transition-colors whitespace-nowrap"
            >
              Burst
            </button>
            <button
              type="button"
              onClick={() => onAudition(previewSwitch)}
              className="px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:bg-cta hover:text-cta-ink hover:border-cta flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" /> Play Key
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
