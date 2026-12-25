import { useEffect, useMemo, useState } from 'react';
import { AudioLines, ChevronDown, ChevronLeft, ChevronRight, GitCompare, Sliders, Star, Trophy, Volume2, X } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import type { SurpriseModRecipe } from '../../data/surpriseModPool';
import type { BaselineId, ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import type { DuplicateClusterInfo } from '../../utils/switchDeduplicator';
import { findSimilarSwitches } from '../../utils/switchFiltering';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { computeCatalogPercentiles } from '../../utils/switchPercentiles';
import { scoreSwitchCandidate } from '../../utils/switchScraperRank';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { classifySwitchProvenance, isModRackActive } from '../../utils/provenance';
import { getQuarantineInfo } from '../../utils/switchQuarantine';
import { AcousticPhaseRibbon } from '../AcousticPhaseRibbon';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { QuarantineBadge } from '../QuarantineBadge';
import { BaselineDeltaStrip } from '../BaselineDeltaStrip';
import { BuildCostStrip } from '../BuildCostStrip';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { GlideSheet } from '../GlideSheet';
import { ModulatorRack } from '../ModulatorRack';
import { SwitchGlyph } from '../SwitchGlyph';
import { SwitchStemVisualizer } from '../SwitchStemVisualizer';
import { AdvancedLiveSignalPanel } from '../advanced/AdvancedLiveSignalPanel';
import { AdvancedSwitchDossier } from '../advanced/AdvancedSwitchDossier';
import { RepositorySurpriseBanner } from './RepositorySurpriseBanner';
import { RepositoryTechMatrix } from './RepositoryTechMatrix';
import { SimilarSwitchesMini } from './SimilarSwitchesMini';
import { SwitchIntelligencePanel } from './SwitchIntelligencePanel';
import { SwitchRatingsPanel } from './SwitchRatingsPanel';

type DrawerTab = 'overview' | 'modulator' | 'telemetry';

export interface RepositorySwitchDrawerProps {
  open: boolean;
  onClose: () => void;
  allSwitches: SwitchProfile[];
  activeSwitch: SwitchProfile;
  activeProvider?: ProviderSample;
  dedupeCluster?: DuplicateClusterInfo;
  mods: ModRackState;
  savedPresets: SavedModPreset[];
  baselineId: BaselineId;
  isFavorite: boolean;
  bracketWinCount?: number;
  compareSlotMap: Map<string, string>;
  activeSurprise?: SurpriseModRecipe | null;
  showCostPredictor?: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onStepSwitch: (dir: -1 | 1) => void;
  onChangeBaseline: (id: BaselineId) => void;
  onChangeMods: (next: ModRackState) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onSelectSwitch: (id: string) => void;
  onSelectProvider: (id: string) => void;
  onAudition: (sw: SwitchProfile, providerId?: string) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string) => void;
  onStemDown: () => void;
  onStemUp: () => void;
  onToggleFavorite: (id: string) => void;
  onRemoveWinner?: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSurpriseMe?: () => void;
  onSaveSurprisePreset?: (recipe: SurpriseModRecipe) => void;
  onDismissSurprise?: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function RepositorySwitchDrawer(props: RepositorySwitchDrawerProps) {
  if (!props.open) return null;
  return <RepositorySwitchDrawerBody {...props} />;
}

function RepositorySwitchDrawerBody(props: RepositorySwitchDrawerProps) {
  const { open, onClose, allSwitches, activeSwitch, activeProvider, mods, baselineId, isFavorite, bracketWinCount = 0, compareSlotMap, activeSurprise, showCostPredictor = false } = props;
  const compareSlotLabel = compareSlotMap.get(activeSwitch.id) ?? null;
  const [tab, setTab] = useState<DrawerTab>('overview');
  const [showMobileMonitors, setShowMobileMonitors] = useState(false);

  const summary = useMemo(() => getSwitchQuickSummary(activeSwitch), [activeSwitch]);
  const intel = useMemo(() => deriveSwitchIntelligence(activeSwitch), [activeSwitch]);
  const percentiles = useMemo(() => computeCatalogPercentiles(activeSwitch, allSwitches), [activeSwitch, allSwitches]);
  const similarSwitches = useMemo(() => findSimilarSwitches(allSwitches, activeSwitch), [allSwitches, activeSwitch]);
  const bestScraper = useMemo(() => scoreSwitchCandidate(activeSwitch), [activeSwitch]);
  const provenance = useMemo(() => classifySwitchProvenance(activeSwitch), [activeSwitch]);
  const quarantineInfo = useMemo(() => getQuarantineInfo(activeSwitch), [activeSwitch]);
  const modsActive = isModRackActive(mods);
  const springWeight = modsActive ? mods.springSwapWeight : null;
  const effectiveWeight = springWeight ?? activeSwitch.bottomOutForce;

  useEffect(() => {
    if (!open) return;
    const audioProv = activeProvider?.audioUrl ? activeProvider : activeSwitch.providers.find((p) => Boolean(p.audioUrl));
    if (audioProv?.audioUrl && !activeSwitch.audioAnalyzed) {
      void acousticEngine.prefetchProviderSample(audioProv, activeSwitch);
    }
  }, [open, activeSwitch, activeProvider]);

  const headerContent = (
    <div className="space-y-1.5 sm:space-y-3">
      <div className="flex items-center sm:items-start gap-2 sm:gap-3 min-w-0">
        <div className="p-1 sm:p-2 rounded-lg bg-canvas border border-line shrink-0 flex items-center justify-center">
          <span className="sm:hidden flex">
            <SwitchGlyph sw={activeSwitch} size={26} />
          </span>
          <span className="hidden sm:flex">
            <SwitchGlyph sw={activeSwitch} size={38} detailed />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h2 className="text-[13px] sm:text-lg font-bold text-ink leading-tight truncate sm:whitespace-normal sm:break-words">
              {activeSwitch.name}
            </h2>
            {bracketWinCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-amber-tint bg-amber-soft border border-amber-mid rounded px-1.5 py-0.5 shrink-0">
                <Trophy className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                <span className="hidden sm:inline">{bracketWinCount > 1 ? `${bracketWinCount}× Winner` : 'Shootout Winner'}</span>
                <span className="sm:hidden">{bracketWinCount > 1 ? `${bracketWinCount}×` : 'Win'}</span>
                {props.onRemoveWinner && (
                  <button
                    type="button"
                    onClick={() => props.onRemoveWinner?.(activeSwitch.id)}
                    aria-label={`Remove ${activeSwitch.name} from bracket winners`}
                    title="Remove from saved bracket winners"
                    className="ml-0.5 hover:text-rose-300"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </span>
            )}
          </div>
          <div className="flex items-center gap-x-1.5 text-[10px] sm:text-xs text-muted leading-tight mt-0.5 truncate">
            <span className="truncate max-w-[110px] sm:max-w-none">{activeSwitch.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize shrink-0">{activeSwitch.type}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize text-ink-2 font-medium shrink-0">{activeSwitch.soundProfile}</span>
            {bestScraper.label.toLowerCase() !== provenance.label.toLowerCase() && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline font-mono text-[11px]">{bestScraper.label}</span>
              </>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 ml-0.5">
              {quarantineInfo && (
                <QuarantineBadge
                  iconOnly
                  sourceLabel={bestScraper.label}
                  reason={quarantineInfo.reason}
                  detail={quarantineInfo.detail}
                  score={quarantineInfo.anomalyScore}
                />
              )}
              <ProvenanceBadge kind={provenance.kind} label={provenance.label} title={provenance.detail} showIcon={false} />
            </span>
          </div>
          <div className="sm:hidden mt-1 flex items-center gap-1.5 min-w-0">
            {quarantineInfo && (
              <QuarantineBadge
                iconOnly
                sourceLabel={bestScraper.label}
                reason={quarantineInfo.reason}
                detail={quarantineInfo.detail}
                score={quarantineInfo.anomalyScore}
              />
            )}
            <ProvenanceBadge kind={provenance.kind} label={provenance.label} title={provenance.detail} showIcon={false} />
          </div>
          <p className="hidden sm:block text-xs text-muted mt-0.5 truncate" title="Estimated loudness is a modeled SwitchLab metric — not SPL-meter measured.">
            {summary.feelBadge} · {summary.loudnessLabel} (est.)
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
        <div
          role="tablist"
          aria-label="Switch details tabs"
          className="flex sm:grid sm:grid-cols-3 p-0.5 sm:p-1 rounded-lg bg-canvas border border-line flex-1 min-w-0 gap-0.5"
        >
          {([
            { id: 'overview', short: 'Overview', full: 'Overview', mobileFlex: 'flex-[1.05]' },
            { id: 'modulator', short: 'Modulator', full: 'Sound Modulator', mobileFlex: 'flex-[1.2]' },
            { id: 'telemetry', short: 'Specs', full: 'Specs & Curves', mobileFlex: 'flex-[0.8]' },
          ] as const).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`${item.mobileFlex} sm:flex-none min-w-0 px-1.5 sm:px-2 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap text-center ${
                tab === item.id ? 'bg-amber-soft text-amber-tint font-semibold border border-amber-mid' : 'text-muted hover:text-ink border border-transparent'
              }`}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.full}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={!props.hasPrev}
            onClick={() => props.onStepSwitch(-1)}
            aria-label="Previous switch"
            className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg border border-line bg-canvas text-muted hover:text-ink disabled:opacity-35"
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            disabled={!props.hasNext}
            onClick={() => props.onStepSwitch(1)}
            aria-label="Next switch"
            className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg border border-line bg-canvas text-muted hover:text-ink disabled:opacity-35"
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const footerContent = (
    <div className="flex items-center justify-between gap-2 min-w-0">
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => props.onAudition(activeSwitch, activeProvider?.providerId)}
          className="h-8 sm:h-9 px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Play</span>
          <span className="hidden sm:inline">Audition Keystroke</span>
        </button>
        {props.onTypingBurst && (
          <button
            type="button"
            onClick={() => props.onTypingBurst!(activeSwitch, activeProvider?.providerId)}
            className="h-8 sm:h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink-2 hover:text-ink inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <AudioLines className="w-3.5 h-3.5 shrink-0" />
            Burst
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={() => props.onToggleCompare(activeSwitch.id)}
          title={compareSlotLabel ? `Remove from Compare Lab (Slot ${compareSlotLabel})` : 'Push to Compare Lab'}
          className={`h-8 sm:h-9 px-2 sm:px-3 text-[11px] sm:text-xs font-medium rounded-lg border whitespace-nowrap inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors ${
            compareSlotLabel ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold' : 'border-line bg-surface text-muted hover:text-ink'
          }`}
        >
          <GitCompare className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden min-[355px]:inline">{compareSlotLabel ? `Slot ${compareSlotLabel}` : 'Compare'}</span>
        </button>
        <button
          type="button"
          disabled={bracketWinCount <= 0 || !props.onRemoveWinner}
          onClick={() => props.onRemoveWinner?.(activeSwitch.id)}
          aria-label={bracketWinCount > 0 ? `Remove ${activeSwitch.name} from bracket winners` : `${activeSwitch.name} has no saved bracket win`}
          title={bracketWinCount > 0 ? `Bracket winner (${bracketWinCount}) — click to remove` : 'Win a Bracket Shootout in Compare Lab to earn a trophy'}
          className={`h-8 sm:h-9 min-w-[32px] sm:min-w-[36px] px-2 sm:px-2.5 inline-flex items-center justify-center gap-1 rounded-lg border shrink-0 transition-colors ${
            bracketWinCount > 0
              ? 'border-amber-mid bg-amber-soft text-amber-tint hover:border-rose-400 hover:text-rose-300'
              : 'border-line bg-surface text-subtle/55 cursor-default'
          }`}
        >
          <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          {bracketWinCount > 1 && <span className="text-[10px] sm:text-[11px] font-mono font-semibold">×{bracketWinCount}</span>}
        </button>
        <button
          type="button"
          aria-label="Toggle favorite switch"
          onClick={() => props.onToggleFavorite(activeSwitch.id)}
          className={`h-8 sm:h-9 min-w-[32px] sm:min-w-[36px] px-2 sm:px-2.5 inline-flex items-center justify-center rounded-lg border shrink-0 ${
            isFavorite ? 'border-amber-mid bg-amber-soft text-amber-tint' : 'border-line bg-surface text-muted hover:text-ink'
          }`}
        >
          <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>
    </div>
  );

  return (
    <GlideSheet
      open={open}
      onClose={onClose}
      layout="center"
      maxWidthClass="max-w-5xl"
      independentColumns={tab === 'modulator'}
      scrollResetKey={`${activeSwitch.id}:${tab}`}
      ariaLabel={activeSwitch.name}
      headerContent={headerContent}
      footerContent={footerContent}
    >
      {activeSurprise && props.onSurpriseMe && (
        <div className="shrink-0">
          <RepositorySurpriseBanner
            recipe={activeSurprise}
            onRollAgain={props.onSurpriseMe}
            onSaveRecipe={props.onSaveSurprisePreset}
            onDismiss={props.onDismissSurprise}
          />
        </div>
      )}

      {showCostPredictor && (
        <div className="shrink-0">
          <BuildCostStrip sw={activeSwitch} mods={mods} variant="spotlight" />
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-5 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-3.5 items-stretch">
            <div className="sm:col-span-5 min-w-0">
              <SwitchStemVisualizer sw={activeSwitch} onPressDown={props.onStemDown} onPressUp={props.onStemUp} />
            </div>
            <div className="sm:col-span-7 min-w-0">
              <AcousticPhaseRibbon sw={activeSwitch} onOpenVisualGuide={props.onOpenVisualGuide} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="sm:hidden text-[11px] font-medium text-muted leading-snug" title="Estimated loudness is a modeled SwitchLab metric — not SPL-meter measured.">
              {summary.feelBadge} · {summary.loudnessLabel} (est.)
            </div>
            <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">{summary.shortDesc}</p>
          </div>

          <BaselineDeltaStrip compact sw={activeSwitch} baselineId={baselineId} effectiveWeight={effectiveWeight} onChangeBaseline={props.onChangeBaseline} />

          <SwitchRatingsPanel sw={activeSwitch} ratings={summary.ratings} intel={intel} percentiles={percentiles} complexity="pro" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-canvas border border-line-soft">
            <div className="flex flex-wrap items-center gap-2 text-xs text-subtle min-w-0">
              <span className="leading-snug">
                State: <span className="font-medium text-ink-2">{modsActive ? 'Active Mod (Simulated)' : 'Stock'}</span> · {activeSwitch.actuationForce}g / {effectiveWeight}g
                {!modsActive && <span className="hidden sm:inline"> · See header badge for source provenance</span>}
              </span>
              {modsActive && (
                <ProvenanceBadge
                  kind="curated"
                  label="Simulated · RBJ DSP"
                  title="Active lubing, foam, tape, plate, mount, and spring mods are simulated in real time via RBJ biquad DSP — not lab recordings of modded hardware."
                  className="shrink-0 whitespace-nowrap"
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => setTab('modulator')}
              className="w-full sm:w-auto justify-center px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink-2 hover:text-ink hover:border-amber-mid inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              Open Modulator Sliders
            </button>
          </div>

          <SimilarSwitchesMini similarSwitches={similarSwitches} onSelectSwitch={props.onSelectSwitch} onAudition={(sw) => props.onAudition(sw)} />

          <SwitchIntelligencePanel
            sw={activeSwitch}
            intel={intel}
            percentiles={percentiles}
            complexity="pro"
            mods={mods}
            onApplyMods={(next, sw) => {
              props.onChangeMods(next);
              acousticEngine.playTypingBurst(sw, next, activeProvider);
            }}
          />
        </div>
      )}

      {tab === 'modulator' && (
        <div className="lg:flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 lg:overflow-hidden">
          <div className="lg:hidden">
            <button
              type="button"
              aria-expanded={showMobileMonitors}
              onClick={() => setShowMobileMonitors((v) => !v)}
              className="w-full px-3.5 py-2.5 min-h-[42px] rounded-lg border border-line bg-canvas text-xs font-medium text-ink-2 flex items-center justify-between gap-2"
            >
              <span className="truncate">
                {showMobileMonitors ? 'Hide Stem Cross-Section & Live Spectrum' : 'Show Stem Cross-Section & Live Spectrum'}
              </span>
              <ChevronDown className={`w-4 h-4 text-muted shrink-0 transition-transform ${showMobileMonitors ? 'rotate-180' : ''}`} />
            </button>
          </div>
          <div className={`${showMobileMonitors ? 'flex' : 'hidden lg:flex'} lg:col-span-5 lg:h-full lg:min-h-0 lg:overflow-y-auto studio-scroll lg:pr-2 lg:border-r lg:border-line-soft flex-col gap-3 min-w-0`}>
            <div className="shrink-0">
              <SwitchStemVisualizer compact sw={activeSwitch} onPressDown={props.onStemDown} onPressUp={props.onStemUp} />
            </div>
            <div className="shrink-0">
              <AcousticPhaseRibbon sw={activeSwitch} onOpenVisualGuide={props.onOpenVisualGuide} />
            </div>
          </div>
          <div className="lg:col-span-7 lg:h-full lg:min-h-0 lg:overflow-y-auto studio-scroll lg:pr-1.5 min-w-0">
            <ModulatorRack
              variant="sheet"
              activeSwitch={activeSwitch}
              mods={mods}
              complexity="advanced"
              showCostPredictor={showCostPredictor}
              onChange={props.onChangeMods}
              savedPresets={props.savedPresets}
              onSavePreset={props.onSavePreset}
              onDeletePreset={props.onDeletePreset}
              onTestSound={() => props.onAudition(activeSwitch, activeProvider?.providerId)}
              onTestSpacebar={() => acousticEngine.playAuditionCycle(activeSwitch, mods, activeProvider, 'space')}
              onOpenVisualGuide={props.onOpenVisualGuide}
            />
          </div>
        </div>
      )}

      {tab === 'telemetry' && (
        <div className="space-y-3">
          <details open className="group rounded-xl bg-canvas border border-line p-3.5">
            <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-semibold text-ink">
              <span>Force-Travel Curve, Materials &amp; Recording Providers</span>
              <ChevronDown className="w-4 h-4 text-muted group-open:rotate-180 transition-transform" />
            </summary>
            <div className="pt-2">
              <RepositoryTechMatrix
                activeSwitch={activeSwitch}
                activeProvider={activeProvider}
                similarSwitches={similarSwitches}
                springSwapWeight={springWeight}
                compareSlotMap={compareSlotMap}
                onSelectProvider={props.onSelectProvider}
                onSelectSwitch={props.onSelectSwitch}
                onAudition={props.onAudition}
                onToggleCompare={props.onToggleCompare}
                onOpenVisualGuide={props.onOpenVisualGuide}
              />
            </div>
          </details>

          <details className="group rounded-xl bg-canvas border border-line p-3.5">
            <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-semibold text-ink">
              <span>Full Engineering Calculus, Live Signal &amp; Scraped Source Dossier</span>
              <ChevronDown className="w-4 h-4 text-muted group-open:rotate-180 transition-transform" />
            </summary>
            <div className="pt-3 space-y-4">
              <AdvancedLiveSignalPanel sw={activeSwitch} mods={mods} />
              <AdvancedSwitchDossier
                sw={activeSwitch}
                mods={mods}
                allSwitches={allSwitches}
                cluster={props.dedupeCluster}
                showCostPredictor={showCostPredictor}
                onSelectSwitch={props.onSelectSwitch}
              />
            </div>
          </details>
        </div>
      )}
    </GlideSheet>
  );
}
