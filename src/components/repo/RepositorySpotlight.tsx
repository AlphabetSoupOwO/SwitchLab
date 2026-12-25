import { useEffect, useMemo } from 'react';
import { AudioLines, ChevronDown, ChevronUp, Dices, Star, Volume2 } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import type { SurpriseModRecipe } from '../../data/surpriseModPool';
import type { BaselineId, ComplexityLevel, ModRackState, ProviderSample, SwitchProfile } from '../../types/switch';
import type { DuplicateClusterInfo } from '../../utils/switchDeduplicator';
import { classifySwitchProvenance } from '../../utils/provenance';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { computeCatalogPercentiles } from '../../utils/switchPercentiles';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { formatMountPinsLabel, summarizeMergedVariants } from '../../utils/switchVariants';
import { AdvancedSwitchDossier } from '../advanced/AdvancedSwitchDossier';
import { BaselineDeltaStrip } from '../BaselineDeltaStrip';
import { BuildCostStrip } from '../BuildCostStrip';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { RepositorySurpriseBanner } from './RepositorySurpriseBanner';
import { RepositoryTechMatrix } from './RepositoryTechMatrix';
import { SimilarSwitchesMini } from './SimilarSwitchesMini';
import { SwitchIntelligencePanel } from './SwitchIntelligencePanel';
import { SwitchRatingsPanel } from './SwitchRatingsPanel';

interface RepositorySpotlightProps {
  allSwitches: SwitchProfile[];
  activeSwitch: SwitchProfile;
  activeProvider?: ProviderSample;
  dedupeCluster?: DuplicateClusterInfo;
  similarSwitches: SwitchProfile[];
  mods: ModRackState;
  baselineId: BaselineId;
  complexity: ComplexityLevel;
  isFavorite: boolean;
  compareSlotMap: Map<string, string>;
  showTechDetails: boolean;
  activeSurprise?: SurpriseModRecipe | null;
  showCostPredictor?: boolean;
  onChangeBaseline: (id: BaselineId) => void;
  onToggleBypass: () => void;
  onApplyMods?: (next: ModRackState, sw: SwitchProfile) => void;
  onToggleTechDetails: () => void;
  onSelectSwitch: (id: string) => void;
  onSelectProvider: (id: string) => void;
  onAudition: (sw: SwitchProfile, providerId?: string) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSurpriseMe?: () => void;
  onSaveSurprisePreset?: (recipe: SurpriseModRecipe) => void;
  onDismissSurprise?: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function RepositorySpotlight(props: RepositorySpotlightProps) {
  const { allSwitches, activeSwitch, activeProvider, mods, baselineId, complexity, isFavorite, compareSlotMap, showTechDetails, activeSurprise, showCostPredictor = false } = props;
  const compareSlotLabel = compareSlotMap.get(activeSwitch.id) ?? null;
  const activeSummary = useMemo(() => getSwitchQuickSummary(activeSwitch), [activeSwitch]);
  const intel = useMemo(() => deriveSwitchIntelligence(activeSwitch), [activeSwitch]);
  const percentiles = useMemo(() => computeCatalogPercentiles(activeSwitch, allSwitches), [activeSwitch, allSwitches]);
  const bestScraper = useMemo(() => scoreSwitchCandidate(activeSwitch), [activeSwitch]);
  const switchProv = useMemo(() => classifySwitchProvenance(activeSwitch), [activeSwitch]);
  const springWeight = !mods.bypassed ? mods.springSwapWeight : null;
  const effectiveWeight = springWeight ?? activeSwitch.bottomOutForce;
  const { ratings } = activeSummary;

  useEffect(() => {
    const audioProv = activeProvider?.audioUrl ? activeProvider : activeSwitch.providers.find((p) => Boolean(p.audioUrl));
    if (audioProv?.audioUrl && !activeSwitch.audioAnalyzed) {
      void acousticEngine.prefetchProviderSample(audioProv, activeSwitch);
    }
  }, [activeSwitch, activeProvider]);

  return (
    <section className="bg-surface border border-line rounded-xl p-3.5 sm:p-5 space-y-4 studio-card">
      <div className="flex flex-col @3xl/workspace:flex-row @3xl/workspace:items-start justify-between gap-4 sm:gap-5 pb-4 border-b border-line">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
          <div className="p-2 sm:p-2.5 rounded-xl bg-canvas border border-line flex flex-col items-center gap-1 shrink-0">
            <SwitchGlyph sw={activeSwitch} size={56} detailed />
            <span
              className="font-mono text-[10px] text-subtle whitespace-nowrap"
              title={summarizeMergedVariants(activeSwitch.mergedVariants).join(' · ') || activeSwitch.mountPins}
            >
              {formatMountPinsLabel(activeSwitch, true)}
            </span>
          </div>
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
              <span>{activeSwitch.brand}</span><span aria-hidden="true">·</span>
              <span className="capitalize">{activeSwitch.type}</span><span aria-hidden="true">·</span>
              <span className="capitalize text-amber-accent font-medium">{activeSwitch.soundProfile}</span><span aria-hidden="true">·</span>
              <span className="text-ink-3">{activeSummary.feelBadge}</span><span aria-hidden="true">·</span>
              <ProvenanceBadge kind={switchProv.kind} label={bestScraper.label} title={switchProv.detail} showIcon={false} />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-ink leading-snug">{activeSwitch.name}</h2>
            <p className="text-xs sm:text-sm text-muted max-w-2xl leading-relaxed">{activeSummary.shortDesc}</p>
            <div className="space-y-0.5 pt-0.5 text-xs">
              <div className="text-muted leading-snug">{activeSummary.effortAnalogy} · {activeSummary.loudnessLabel} <span className="text-subtle">(est.)</span></div>
              {(complexity === 'pro' || complexity === 'advanced') && (
                <div className="text-amber-accent leading-snug font-mono text-[11px]">{ratings.basisNote}</div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 @3xl/workspace:w-[48%] shrink-0">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center @3xl/workspace:justify-end gap-2">
            <button type="button" onClick={() => props.onAudition(activeSwitch, activeProvider?.providerId)} className="col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-0 px-4 py-2 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs">
              <Volume2 className="w-3.5 h-3.5" /> Audition Keystroke
            </button>
            {props.onSurpriseMe && (
              <button type="button" onClick={props.onSurpriseMe} className="min-h-[40px] sm:min-h-0 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 whitespace-nowrap">
                <Dices className="w-3.5 h-3.5" /> Surprise Me
              </button>
            )}
            <button type="button" onClick={props.onToggleBypass} className={`min-h-[40px] sm:min-h-0 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap flex items-center justify-center ${mods.bypassed ? 'border-line-strong bg-canvas text-ink-3 hover:border-muted' : 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'}`}>
              {mods.bypassed ? 'Stock Sound' : 'Mods Active'}
            </button>
            {props.onTypingBurst && (
              <button type="button" onClick={() => props.onTypingBurst!(activeSwitch, activeProvider?.providerId)} className="min-h-[40px] sm:min-h-0 px-3 py-2 text-xs font-medium rounded-lg border border-amber-mid/70 bg-amber-soft/60 text-amber-tint hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 whitespace-nowrap">
                <AudioLines className="w-3.5 h-3.5" /> Typing Burst
              </button>
            )}
            <button type="button" onClick={() => props.onToggleCompare(activeSwitch.id)} className={`min-h-[40px] sm:min-h-0 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap flex items-center justify-center ${compareSlotLabel ? 'border-amber-accent bg-amber-soft text-amber-tint font-semibold' : 'border-line-strong bg-canvas text-ink-3 hover:border-amber-mid'}`}>
              {compareSlotLabel ? `Compare · Slot ${compareSlotLabel}` : 'Compare'}
            </button>
            <button type="button" aria-label="Toggle favorite switch" onClick={() => props.onToggleFavorite(activeSwitch.id)} className={`min-h-[40px] sm:min-h-0 p-2 rounded-lg border transition-colors flex items-center justify-center gap-1.5 text-xs ${isFavorite ? 'border-amber-mid bg-amber-soft text-amber-accent' : 'border-line-strong bg-canvas text-muted hover:text-ink'}`}>
              <Star className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
              <span className="sm:hidden">{isFavorite ? 'Saved' : 'Save Switch'}</span>
            </button>
          </div>

          <SimilarSwitchesMini similarSwitches={props.similarSwitches} onSelectSwitch={props.onSelectSwitch} onAudition={(sw) => props.onAudition(sw)} />
        </div>
      </div>

      {activeSurprise && props.onSurpriseMe && (
        <RepositorySurpriseBanner
          recipe={activeSurprise}
          onRollAgain={props.onSurpriseMe}
          onSaveRecipe={props.onSaveSurprisePreset}
          onDismiss={props.onDismissSurprise}
        />
      )}

      <BaselineDeltaStrip compact sw={activeSwitch} baselineId={baselineId} effectiveWeight={effectiveWeight} onChangeBaseline={props.onChangeBaseline} />

      {showCostPredictor && <BuildCostStrip sw={activeSwitch} mods={mods} variant="spotlight" />}

      <SwitchRatingsPanel sw={activeSwitch} ratings={ratings} intel={intel} percentiles={percentiles} complexity={complexity} />

      <SwitchIntelligencePanel
        sw={activeSwitch} intel={intel} percentiles={percentiles}
        complexity={complexity} mods={mods} onApplyMods={props.onApplyMods}
      />

      {complexity === 'simple' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
          <div className="min-w-0"><span className="block text-[11px] text-subtle">Sound Character</span><span className="text-ink-2 leading-snug">{activeSummary.soundCue}</span></div>
          <div className="min-w-0"><span className="block text-[11px] text-subtle">Keystroke Travel</span><span className="text-ink-2 leading-snug">{activeSwitch.totalTravel <= 3.6 ? 'Shorter, snappier bottom-out' : 'Full standard mechanical travel'}</span></div>
          <div className="min-w-0"><span className="block text-[11px] text-subtle">Best For</span><span className="text-ink-2 leading-snug">{activeSummary.bestFor}</span></div>
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 @2xl/workspace:grid-cols-4 gap-3 text-xs">
            <div className="min-w-0"><span className="block text-[11px] text-subtle">Weight (Act / Bot)</span><span className="font-mono tabular-nums text-ink">{activeSwitch.actuationForce}g / {effectiveWeight}g</span></div>
            <div className="min-w-0"><span className="block text-[11px] text-subtle">Travel Distance</span><span className="font-mono tabular-nums text-ink">{activeSwitch.preTravel.toFixed(1)}–{activeSwitch.totalTravel.toFixed(1)} mm</span></div>
            <div className="min-w-0"><span className="block text-[11px] text-subtle">Materials</span><span className="text-ink-2 leading-snug">{activeSwitch.stemMaterial} / {activeSwitch.bottomHousing}</span></div>
            <div className="min-w-0"><span className="block text-[11px] text-subtle">Best For</span><span className="text-ink-2 leading-snug">{activeSummary.bestFor}</span></div>
          </div>

          <div className="flex justify-start sm:justify-end">
            <button type="button" onClick={props.onToggleTechDetails} className="px-3 py-1.5 text-xs font-medium rounded-lg border border-line-strong bg-canvas text-ink-3 hover:border-amber-mid flex items-center gap-1.5 whitespace-nowrap">
              {showTechDetails ? 'Hide Specs, Force Curve & Providers' : 'Specs, Force Curve & Providers'}
              {showTechDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {complexity !== 'simple' && showTechDetails && (
        <RepositoryTechMatrix
          activeSwitch={activeSwitch} activeProvider={activeProvider} similarSwitches={props.similarSwitches}
          springSwapWeight={springWeight} compareSlotMap={compareSlotMap} onSelectProvider={props.onSelectProvider} onSelectSwitch={props.onSelectSwitch}
          onAudition={props.onAudition} onToggleCompare={props.onToggleCompare} onOpenVisualGuide={props.onOpenVisualGuide}
        />
      )}

      {complexity === 'advanced' && (
        <AdvancedSwitchDossier
          sw={activeSwitch}
          mods={mods}
          allSwitches={allSwitches}
          cluster={props.dedupeCluster}
          showCostPredictor={showCostPredictor}
          onSelectSwitch={props.onSelectSwitch}
        />
      )}
    </section>
  );
}
