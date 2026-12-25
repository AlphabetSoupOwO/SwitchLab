import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Database, Search, X } from 'lucide-react';
import { WIKI_CHAPTERS, WIKI_TERMS } from '../data/wikiData';
import type { SwitchProfile } from '../types/switch';
import type { ActiveTab } from './AppHeader';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { WikiBuyingTroubleshootSection } from './wiki/WikiBuyingTroubleshootSection';
import { WikiGlossarySection } from './wiki/WikiGlossarySection';
import { WikiHardwareSection } from './wiki/WikiHardwareSection';
import { WikiIntroSection } from './wiki/WikiIntroSection';
import { WikiMethodologySection } from './wiki/WikiMethodologySection';
import { WikiModsSection } from './wiki/WikiModsSection';
import { WikiTypesSoundSection } from './wiki/WikiTypesSoundSection';

interface WikiViewProps {
  switches: SwitchProfile[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}

function matchesAnyKeyword(q: string, keywords: string[]): boolean {
  if (!q) return true;
  return keywords.some((k) => k.includes(q) || q.includes(k));
}

export function WikiView({ switches, onNavigate, onOpenVisualGuide }: WikiViewProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filteredTerms = useMemo(() => {
    if (!q) return WIKI_TERMS;
    return WIKI_TERMS.filter((t) =>
      [t.title, t.ruleOfThumb, t.detail].some((text) => text.toLowerCase().includes(q))
    );
  }, [q]);

  const showIntroSection = matchesAnyKeyword(q, [
    'keyboard', 'switch', 'keycap', 'plate', 'case', 'stabilizer', 'rubber', 'spring', 'start', 'hotswap', 'hot-swap', 'solder', '60%', '65%', '75%', '80%', 'tkl', '100%', 'size', 'anatomy',
  ]);
  const showTypesSection = matchesAnyKeyword(q, [
    'linear', 'tactile', 'clicky', 'silent', 'thock', 'clack', 'marbly', 'creamy', 'crisp', 'muted', 'sound', 'feel', 'phase', 'click-bar', 'jacket', 'bump', 'bottom-out', 'top-out',
  ]);
  const showNumbersHardware = matchesAnyKeyword(q, [
    'spring', 'single-stage', 'dual-stage', 'progressive', 'long spring', 'polymer', 'nylon', 'pa12', 'pa66', 'polycarbonate', 'pom', 'uhmwpe', 'pok', 'plastic', 'numbers', 'grams', 'weight',
  ]);
  const showBuildHardware = matchesAnyKeyword(q, [
    'plate', 'polypropylene', 'pp', 'fr4', 'aluminum', 'carbon fiber', 'brass', 'mount', 'gasket', 'tray', 'top mount', 'o-ring', 'keycap', 'pbt', 'abs', 'double-shot', 'dye-sub', 'cherry', 'sa', 'profile',
  ]);
  const showModsSection = matchesAnyKeyword(q, [
    'mod', 'lube', '205g0', '3203', 'gpl 105', 'bag lube', 'foam', 'pe foam', 'tape', 'tempest', 'film', 'force-break', 'force break', 'whisper', 'clack', 'before', 'after',
  ]);
  const showBuying = matchesAnyKeyword(q, [
    'buy', 'buying', 'compatibility', 'optical', 'hall-effect', 'magnetic', 'outemu', 'north', 'south', 'interference', '3-pin', '5-pin', 'count', 'how many', 'toolkit', 'puller', 'opener', 'tweezers',
  ]);
  const showTroubleshooting = matchesAnyKeyword(q, [
    'troubleshoot', 'fix', 'rattle', 'spacebar', 'ping', 'hollow', 'echo', 'mushy', 'chatter', 'double', 'loose', 'bent pin', 'dead key', 'problem',
  ]);
  const showMethodology = matchesAnyKeyword(q, [
    'data', 'math', 'calculation', 'calculate', 'formula', 'rating', 'ratings', 'grade', 'tier', 'percentile', 'percentiles', 'prediction', 'predictions',
    'dba', 'loudness', 'cost', 'confidence', 'hysteresis', 'linearity', 'r2', 'spring rate', 'work', 'energy', 'kinetic', 'snapback',
    'fft', 'biquad', 'dsp', 'rbj', 'scratch', 'ping', 'decay', 'dedupe', 'deduplication', 'duplicate', 'duplicates', 'merge', 'jaccard',
    'quarantine', 'quarantined', 'anomaly', 'outlier', 'mad', 'z-score', 'zscore', 'dealbreaker', 'clipping', 'hiss', 'dead', 'corrupt', 'unplayable', 'dsp-first', 'audit', 'inverted', 'noise floor', 'snr', 'crest', 'hnr', 'flatness',
    'scraper', 'authority', 'quiz', 'wildcard', 'wildcards', 'value pick', 'scorecard', 'methodology', 'pipeline', 'p-bump', 'd-bump',
    'smoothness', 'warmth', 'crispness', 'control', 'quietness', 'speed', 'comfort', 'readiness', 'radar', 'prescription', 'csv',
    'theremingoat', 'switchdb', 'switchesdb', 'mechvibes', 'klinkmac', 'monkeysounds', 'mechsim', 'wayclick', 'keyboard builder',
  ]);

  const numbersChapter = WIKI_CHAPTERS.find((c) => c.id === 'numbers')!;
  const usingChapter = WIKI_CHAPTERS.find((c) => c.id === 'using-switchlab')!;
  const numbersEntries = filteredTerms.filter((t) => t.chapter === 'numbers');
  const usingEntries = filteredTerms.filter((t) => t.chapter === 'using-switchlab');

  const hasAnyResult =
    showIntroSection ||
    showTypesSection ||
    showNumbersHardware ||
    showBuildHardware ||
    showModsSection ||
    showBuying ||
    showTroubleshooting ||
    showMethodology ||
    numbersEntries.length > 0 ||
    usingEntries.length > 0;

  const jumpToChapter = (id: string) => {
    const el = document.getElementById(`wiki-${id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6 py-1 sm:py-2">
      <header className="bg-surface border border-line rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 studio-card">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-medium text-amber-accent flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>SwitchLab Complete Field Guide &amp; Wiki</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Everything Switches &amp; Keyboards, Zero Fluff.
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Learn keyboard anatomy, hear feel families and 6 live mod recipes, compare plate and keycap materials, check compatibility rules, and troubleshoot real build quirks.
          </p>
        </div>

        <div className="relative w-full lg:w-80 shrink-0">
          <Search className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ping, FR4, lube, silent..."
            aria-label="Search SwitchLab Wiki"
            className="w-full pl-9 pr-9 py-2.5 text-base sm:text-sm bg-canvas border border-line-strong rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear wiki search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-subtle hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 lg:sticky lg:top-[4.5rem] space-y-3">
          <div className="bg-surface border border-line rounded-xl p-2.5 sm:p-3 studio-card space-y-1.5 lg:space-y-0">
            <div className="px-1.5 flex items-center justify-between text-[11px] font-medium text-muted lg:hidden">
              <span>Jump to Chapter</span>
              <span>Swipe →</span>
            </div>
            <div className="px-2 py-1 text-xs font-semibold text-muted hidden lg:block">9 Practical Chapters</div>
            <nav aria-label="Wiki chapters" className="flex lg:flex-col gap-1.5 lg:gap-1 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
              {WIKI_CHAPTERS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => jumpToChapter(ch.id)}
                  className="px-3 py-1.5 lg:py-2 text-left text-xs font-medium rounded-lg border border-line bg-canvas lg:border-transparent lg:bg-transparent text-ink-2 hover:text-ink hover:bg-amber-soft/70 transition-colors whitespace-nowrap lg:whitespace-normal shrink-0"
                >
                  {ch.title}
                </button>
              ))}
            </nav>
          </div>

          <div className="hidden lg:block bg-surface border border-line rounded-xl p-4 space-y-2.5 studio-card">
            <div className="text-xs font-semibold text-ink">Ready for a recommendation?</div>
            <p className="text-xs text-muted leading-relaxed">
              Take our 10-question Switch Finder Quiz—it guides you step by step with real sound previews.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center justify-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              Take Switch Finder Quiz
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sources')}
              className="w-full py-1.5 px-3 text-xs font-medium rounded-lg border border-line bg-canvas text-muted hover:text-ink transition-colors flex items-center justify-center gap-1.5"
            >
              <Database className="w-3.5 h-3.5" />
              View Public Sources
            </button>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-8 min-w-0">
          {showIntroSection && <WikiIntroSection onOpenVisualGuide={onOpenVisualGuide} />}
          {showTypesSection && <WikiTypesSoundSection switches={switches} />}
          <WikiGlossarySection
            chapter={numbersChapter}
            entries={numbersEntries}
            onOpenVisualGuide={onOpenVisualGuide}
          />
          {(showNumbersHardware || showBuildHardware) && (
            <WikiHardwareSection
              showNumbersHardware={showNumbersHardware}
              showBuildHardware={showBuildHardware}
              onOpenVisualGuide={onOpenVisualGuide}
            />
          )}
          {showModsSection && <WikiModsSection switches={switches} onOpenVisualGuide={onOpenVisualGuide} />}
          {(showBuying || showTroubleshooting) && (
            <WikiBuyingTroubleshootSection
              showBuying={showBuying}
              showTroubleshooting={showTroubleshooting}
            />
          )}
          <WikiGlossarySection
            chapter={usingChapter}
            entries={usingEntries}
            onOpenVisualGuide={onOpenVisualGuide}
          />
          {showMethodology && <WikiMethodologySection />}

          {!hasAnyResult && (
            <div className="bg-surface border border-line rounded-xl p-8 text-center space-y-2">
              <p className="text-sm text-ink-2">No wiki topics matched &ldquo;{query}&rdquo;.</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint"
              >
                Show All 9 Wiki Chapters
              </button>
            </div>
          )}

          <div className="bg-surface border border-line rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 studio-card">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-ink">Try What You Just Learned</div>
              <p className="text-xs text-muted">Scroll switches smoothly and click any card to open a 2-column Sound Modulator popup.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('repository')}
              className="px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Browse Repository
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
