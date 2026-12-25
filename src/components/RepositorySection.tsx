import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowUp, Trash2, Trophy } from 'lucide-react';
import type { SurpriseModRecipe } from '../data/surpriseModPool';
import { useVirtualGrid } from '../hooks/useVirtualGrid';
import { DEFAULT_REPO_FILTERS, toggleArrayValue, type RepoFilterState, type SortOption } from '../types/filter';
import type { BaselineId, ModRackState, SavedModPreset, SwitchProfile } from '../types/switch';
import type { DedupeCatalogResult } from '../utils/switchDeduplicator';
import { computeFacetCounts, filterAndSortSwitchesAdvanced } from '../utils/switchFiltering';
import {
  formatQuarantineReasonBreakdown,
  getQuarantinedAuditEntries,
  isQuarantinedSwitch,
  resolveRepositoryPool,
  sortActiveBeforeQuarantined,
  summarizeQuarantineReasons,
} from '../utils/switchQuarantine';
import { AdvancedDuplicateAuditModal } from './advanced/AdvancedDuplicateAuditModal';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { CatalogAcousticMap } from './repo/CatalogAcousticMap';
import { QuarantineAuditModal } from './repo/QuarantineAuditModal';
import { RepositoryFilterBar } from './repo/RepositoryFilterBar';
import { RepositoryQuickShelf } from './repo/RepositoryQuickShelf';
import { RepositorySwitchDrawer } from './repo/RepositorySwitchDrawer';
import { SwitchGridCard } from './repo/SwitchGridCard';

interface RepositorySectionProps {
  switches: SwitchProfile[];
  rawSwitches?: SwitchProfile[];
  dedupe?: DedupeCatalogResult;
  activeSwitch: SwitchProfile;
  activeProviderId: string;
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
  favorites: string[];
  compareSlotMap: Map<string, string>;
  mods: ModRackState;
  savedPresets: SavedModPreset[];
  baselineId: BaselineId;
  activeSurprise?: SurpriseModRecipe | null;
  showCostPredictor?: boolean;
  onChangeBaseline: (id: BaselineId) => void;
  onChangeMods: (next: ModRackState) => void;
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onSelectSwitch: (id: string) => void;
  onSelectProvider: (providerId: string) => void;
  onAudition: (sw: SwitchProfile, providerId?: string) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string) => void;
  onStemDown: () => void;
  onStemUp: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onComparePair?: (aId: string, bId: string) => void;
  onSurpriseMe?: () => void;
  onSaveSurprisePreset?: (recipe: SurpriseModRecipe) => void;
  onDismissSurprise?: () => void;
  lockedExtendedCount?: number;
  onUnlockExtended?: () => Promise<void>;
  onOpenSources?: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
  winnersOnly?: boolean;
  bracketWinnerMap?: Map<string, number>;
  onToggleWinnersOnly?: () => void;
  onResetWinnersOnly?: () => void;
  onRemoveWinner?: (id: string) => void;
  onClearAllWinners?: () => void;
  onOpenCompareLab?: () => void;
}

export function RepositorySection(props: RepositorySectionProps) {
  const [filters, setFilters] = useState<RepoFilterState>(DEFAULT_REPO_FILTERS);
  const [unlocking, setUnlocking] = useState(false);
  const [auditModal, setAuditModal] = useState<{ open: boolean; query: string }>({ open: false, query: '' });
  const [quarantineAuditOpen, setQuarantineAuditOpen] = useState(false);
  const catalogTopRef = useRef<HTMLElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const activeShowRaw = filters.showRawUnculled && Boolean(props.rawSwitches?.length);
  const activeCulledOnly = filters.culledOnly && !activeShowRaw;
  const sourceCatalog = activeShowRaw && props.rawSwitches ? props.rawSwitches : props.switches;
  const pool = useMemo(
    () => resolveRepositoryPool(sourceCatalog, filters.includeQuarantined, filters.query),
    [sourceCatalog, filters.includeQuarantined, filters.query]
  );
  const quarantineReasonBreakdown = useMemo(() => {
    if (pool.quarantinedCount <= 0) return undefined;
    return formatQuarantineReasonBreakdown(summarizeQuarantineReasons(sourceCatalog));
  }, [pool.quarantinedCount, sourceCatalog]);
  const quarantinedAuditEntries = useMemo(() => {
    if (!quarantineAuditOpen && pool.quarantinedCount <= 0) return [];
    return getQuarantinedAuditEntries(sourceCatalog);
  }, [quarantineAuditOpen, pool.quarantinedCount, sourceCatalog]);
  const activeOnlyCatalog = useMemo(
    () => sourceCatalog.filter((sw) => !isQuarantinedSwitch(sw)),
    [sourceCatalog]
  );
  const favoritesSet = useMemo(() => new Set(props.favorites), [props.favorites]);
  const clusterWinnerIds = useMemo(
    () => (activeCulledOnly && props.dedupe ? new Set(props.dedupe.clusterByWinnerId.keys()) : null),
    [activeCulledOnly, props.dedupe]
  );

  const effectiveFilters = useMemo<RepoFilterState>(
    () => ({ ...filters, culledOnly: activeCulledOnly, showRawUnculled: activeShowRaw }),
    [filters, activeCulledOnly, activeShowRaw]
  );

  const handleToggleFilter = useCallback(
    <K extends keyof RepoFilterState>(key: K, value: RepoFilterState[K] extends Array<infer U> ? U : never) => {
      setFilters((prev) => ({
        ...prev,
        [key]: toggleArrayValue(prev[key] as Array<typeof value>, value),
      }));
    },
    []
  );

  const handleClearAllFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_REPO_FILTERS,
      viewMode: prev.viewMode,
      showRawUnculled: prev.showRawUnculled,
    }));
    propsRef.current.onResetWinnersOnly?.();
  }, []);

  const [confirmClearBanner, setConfirmClearBanner] = useState(false);

  const winnersCount = useMemo(() => {
    if (!props.bracketWinnerMap || props.bracketWinnerMap.size === 0) return 0;
    let count = 0;
    for (const sw of pool.browsePool) {
      if ((props.bracketWinnerMap.get(sw.id) ?? 0) > 0) count++;
    }
    return count;
  }, [pool.browsePool, props.bracketWinnerMap]);

  const starredSwitches = useMemo(() => {
    if (props.favorites.length === 0) return [];
    const byId = new Map(props.switches.map((sw) => [sw.id, sw]));
    return props.favorites.map((id) => byId.get(id)).filter((sw): sw is SwitchProfile => Boolean(sw));
  }, [props.favorites, props.switches]);

  const winnerSwitches = useMemo(() => {
    if (!props.bracketWinnerMap || props.bracketWinnerMap.size === 0) return [];
    const byId = new Map(props.switches.map((sw) => [sw.id, sw]));
    const items: Array<{ sw: SwitchProfile; wins: number }> = [];
    for (const [id, wins] of props.bracketWinnerMap.entries()) {
      const sw = byId.get(id);
      if (sw && wins > 0) items.push({ sw, wins });
    }
    return items;
  }, [props.bracketWinnerMap, props.switches]);

  useEffect(() => {
    setConfirmClearBanner(false);
  }, [props.winnersOnly, winnersCount]);

  const filteredSwitches = useMemo(() => {
    const list = filterAndSortSwitchesAdvanced(
      pool.queryPool,
      effectiveFilters,
      props.favorites,
      props.bracketWinnerMap,
      Boolean(props.winnersOnly),
      clusterWinnerIds
    );
    if (effectiveFilters.sortBy === 'default' && pool.includesQuarantinedViaSearch) {
      return sortActiveBeforeQuarantined(list);
    }
    return list;
  }, [pool.queryPool, pool.includesQuarantinedViaSearch, effectiveFilters, props.favorites, props.bracketWinnerMap, props.winnersOnly, clusterWinnerIds]);

  const searchQuarantinedMatchCount = useMemo(() => {
    if (!pool.includesQuarantinedViaSearch) return 0;
    let count = 0;
    for (let i = 0; i < filteredSwitches.length; i++) {
      if (isQuarantinedSwitch(filteredSwitches[i])) count++;
    }
    return count;
  }, [pool.includesQuarantinedViaSearch, filteredSwitches]);

  const facets = useMemo(
    () =>
      computeFacetCounts(
        pool.queryPool,
        effectiveFilters,
        props.favorites,
        props.bracketWinnerMap,
        Boolean(props.winnersOnly),
        clusterWinnerIds
      ),
    [pool.queryPool, effectiveFilters, props.favorites, props.bracketWinnerMap, props.winnersOnly, clusterWinnerIds]
  );

  const vGrid = useVirtualGrid<HTMLDivElement>({
    itemCount: filteredSwitches.length,
    estimatedRowHeight: 246,
    gap: 16,
    overscanRows: 3,
  });

  const visibleSwitches = useMemo(
    () => filteredSwitches.slice(vGrid.startIndex, vGrid.endIndex),
    [filteredSwitches, vGrid.startIndex, vGrid.endIndex]
  );

  const handleCardSelect = useCallback((sw: SwitchProfile) => {
    propsRef.current.onSelectSwitch(sw.id);
    propsRef.current.onAudition(sw);
    propsRef.current.onOpenDrawer();
  }, []);

  const handleCardAudition = useCallback((sw: SwitchProfile) => {
    propsRef.current.onSelectSwitch(sw.id);
    propsRef.current.onAudition(sw);
  }, []);

  const handleCardBurst = useCallback((sw: SwitchProfile) => {
    propsRef.current.onSelectSwitch(sw.id);
    propsRef.current.onTypingBurst?.(sw);
  }, []);

  const handleCardToggleCompare = useCallback((id: string) => propsRef.current.onToggleCompare(id), []);
  const handleCardFavorite = useCallback((id: string) => propsRef.current.onToggleFavorite(id), []);
  const handleCardRemoveWinner = useCallback((id: string) => propsRef.current.onRemoveWinner?.(id), []);
  const handleInspectDuplicates = useCallback((name: string) => setAuditModal({ open: true, query: name }), []);

  const activeProvider = props.activeSwitch.providers.find((p) => p.providerId === props.activeProviderId) || props.activeSwitch.providers[0];
  const activeIdx = props.drawerOpen ? filteredSwitches.findIndex((sw) => sw.id === props.activeSwitch.id) : -1;

  const handleStepSwitch = (dir: -1 | 1) => {
    if (filteredSwitches.length === 0) return;
    const nextIdx = activeIdx < 0 ? 0 : Math.max(0, Math.min(filteredSwitches.length - 1, activeIdx + dir));
    const target = filteredSwitches[nextIdx];
    if (target) {
      props.onSelectSwitch(target.id);
      props.onAudition(target);
    }
  };

  const handleUnlockExtended = async () => {
    if (!props.onUnlockExtended || unlocking) return;
    setUnlocking(true);
    try { await props.onUnlockExtended(); } finally { setUnlocking(false); }
  };

  return (
    <div className="space-y-4">
      <section ref={catalogTopRef} className="space-y-3 scroll-mt-20">
        <RepositoryFilterBar
          filters={effectiveFilters}
          facets={facets}
          favoritesCount={props.favorites.length}
          winnersOnly={Boolean(props.winnersOnly)}
          winnersCount={winnersCount}
          filteredCount={filteredSwitches.length}
          totalCount={pool.browsePool.length}
          rawCount={props.dedupe?.rawCount ?? sourceCatalog.length}
          culledCount={props.dedupe?.culledCount ?? 0}
          activePoolCount={pool.activeCount}
          quarantinedCount={pool.quarantinedCount}
          quarantineReasonBreakdown={quarantineReasonBreakdown}
          searchQuarantinedMatchCount={searchQuarantinedMatchCount}
          onQueryChange={(query) => setFilters((p) => ({ ...p, query }))}
          onToggleFilter={handleToggleFilter}
          onClearTypes={() => setFilters((p) => ({ ...p, types: [] }))}
          onToggleFavoritesOnly={() => setFilters((p) => ({ ...p, favoritesOnly: !p.favoritesOnly }))}
          onToggleWinnersOnly={() => props.onToggleWinnersOnly?.()}
          onResetWinnersOnly={props.onResetWinnersOnly}
          onSortChange={(sortBy: SortOption) => setFilters((p) => ({ ...p, sortBy }))}
          onViewModeChange={(viewMode) => setFilters((p) => ({ ...p, viewMode }))}
          onToggleCulledOnly={() => setFilters((p) => ({ ...p, culledOnly: !p.culledOnly }))}
          onToggleShowRaw={() => setFilters((p) => ({ ...p, showRawUnculled: !p.showRawUnculled }))}
          onToggleIncludeQuarantined={() => setFilters((p) => ({ ...p, includeQuarantined: !p.includeQuarantined }))}
          onOpenDuplicateAudit={() => setAuditModal({ open: true, query: '' })}
          onOpenQuarantineAudit={() => setQuarantineAuditOpen(true)}
          onClearAll={handleClearAllFilters}
          onSurpriseMe={() => {
            props.onSurpriseMe?.();
            props.onOpenDrawer();
          }}
        />

        <RepositoryQuickShelf
          starredSwitches={starredSwitches}
          winnerSwitches={winnerSwitches}
          favoritesOnly={filters.favoritesOnly}
          winnersOnly={Boolean(props.winnersOnly)}
          onJumpToSwitch={handleCardSelect}
          onAudition={handleCardAudition}
          onRemoveStar={handleCardFavorite}
          onRemoveWinner={(id) => props.onRemoveWinner?.(id)}
          onClearAllWinners={() => props.onClearAllWinners?.()}
          onToggleFavoritesFilter={() => setFilters((p) => ({ ...p, favoritesOnly: !p.favoritesOnly }))}
          onToggleWinnersFilter={() => props.onToggleWinnersOnly?.()}
          onOpenCompareLab={props.onOpenCompareLab}
        />

        {props.winnersOnly && winnersCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-soft/40 border border-amber-mid text-xs">
            <div className="flex items-center gap-2 text-ink">
              <Trophy className="w-3.5 h-3.5 text-amber-accent shrink-0" />
              <span>
                Showing <strong className="font-mono tabular-nums">{winnersCount}</strong> saved Bracket Shootout {winnersCount === 1 ? 'winner' : 'winners'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {props.onClearAllWinners && (
                <button
                  type="button"
                  onClick={() => {
                    if (!confirmClearBanner) { setConfirmClearBanner(true); return; }
                    props.onClearAllWinners?.();
                    setConfirmClearBanner(false);
                  }}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                    confirmClearBanner
                      ? 'border-rose-400 text-rose-300 bg-canvas'
                      : 'border-line bg-surface text-muted hover:text-ink'
                  }`}
                >
                  <Trash2 className="w-3 h-3" />
                  {confirmClearBanner ? 'Confirm clear all' : 'Clear all'}
                </button>
              )}
              <button
                type="button"
                onClick={() => props.onResetWinnersOnly?.()}
                className="px-2.5 py-1 rounded-md border border-line bg-surface text-ink-2 hover:border-amber-accent text-[11px] font-medium whitespace-nowrap"
              >
                Show All Switches
              </button>
            </div>
          </div>
        )}

        {(props.lockedExtendedCount ?? 0) > 0 && props.onUnlockExtended && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 rounded-xl bg-surface border border-line text-xs studio-card">
            <span className="text-muted">
              <span className="font-mono tabular-nums text-ink">{pool.activeCount}</span> active switches loaded · <span className="font-mono tabular-nums text-ink-2">{props.lockedExtendedCount}</span> extended community archives available
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {props.onOpenSources && (
                <button type="button" onClick={props.onOpenSources} className="px-3 py-1.5 rounded-md border border-line bg-canvas text-muted hover:text-ink whitespace-nowrap">
                  Manage Sources
                </button>
              )}
              <button
                type="button" disabled={unlocking} onClick={handleUnlockExtended}
                className="px-3 py-1.5 rounded-md border border-line-strong bg-surface-active text-ink font-medium hover:border-amber-accent disabled:opacity-50 whitespace-nowrap"
              >
                {unlocking ? 'Unlocking...' : 'Unlock Extended Archives'}
              </button>
            </div>
          </div>
        )}

        {filteredSwitches.length === 0 ? (
          <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-3">
            <p className="text-sm text-ink-3">
              {props.winnersOnly && winnersCount === 0
                ? 'No Bracket Shootout winners saved yet. Finish a shootout in Compare Lab to crown winners here.'
                : 'No switches match your current search or filters.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {props.winnersOnly && winnersCount === 0 && props.onOpenCompareLab && (
                <button
                  type="button"
                  onClick={props.onOpenCompareLab}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover"
                >
                  Open Compare Lab
                </button>
              )}
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="px-3.5 py-2 text-xs font-medium rounded-lg bg-canvas border border-line-strong text-amber-accent hover:border-amber-accent"
              >
                Reset Filters
              </button>
            </div>
          </div>
        ) : filters.viewMode === 'map' ? (
          <CatalogAcousticMap
            switches={filteredSwitches}
            activeSwitchId={props.activeSwitch.id}
            onSelectSwitch={handleCardSelect}
          />
        ) : (
          <div ref={vGrid.containerRef} className="relative w-full" style={{ minHeight: `${vGrid.totalHeight}px` }}>
            <div
              className="grid gap-4"
              style={{
                transform: `translateY(${vGrid.offsetY}px)`,
                gridTemplateColumns: `repeat(${vGrid.columns}, minmax(0, 1fr))`,
              }}
            >
              {visibleSwitches.map((sw) => {
                const dupCount = !activeShowRaw ? (props.dedupe?.clusterByWinnerId.get(sw.id)?.culled.length ?? 0) : 0;
                return (
                  <SwitchGridCard
                    key={activeShowRaw ? `${sw.id}-${sw.sourceOrigin}` : sw.id}
                    sw={sw}
                    isSelected={props.drawerOpen && sw.id === props.activeSwitch.id}
                    compareSlotLabel={props.compareSlotMap.get(sw.id) ?? null}
                    isFavorite={favoritesSet.has(sw.id)}
                    bracketWinCount={props.bracketWinnerMap?.get(sw.id) ?? 0}
                    showCostPredictor={props.showCostPredictor}
                    culledDupCount={dupCount}
                    onInspectDuplicates={dupCount > 0 ? handleInspectDuplicates : undefined}
                    onSelect={handleCardSelect}
                    onAudition={handleCardAudition}
                    onTypingBurst={props.onTypingBurst ? handleCardBurst : undefined}
                    onToggleCompare={handleCardToggleCompare}
                    onToggleFavorite={handleCardFavorite}
                    onRemoveWinner={props.onRemoveWinner ? handleCardRemoveWinner : undefined}
                  />
                );
              })}
            </div>
          </div>
        )}
      </section>

      <ScrollTopFloatingButton targetRef={catalogTopRef} hidden={props.drawerOpen} />

      {props.drawerOpen && (
        <RepositorySwitchDrawer
          open={props.drawerOpen}
          onClose={props.onCloseDrawer}
          allSwitches={activeOnlyCatalog}
          activeSwitch={props.activeSwitch}
          activeProvider={activeProvider}
          dedupeCluster={props.dedupe?.clusterByWinnerId.get(props.activeSwitch.id)}
          mods={props.mods}
          savedPresets={props.savedPresets}
          baselineId={props.baselineId}
          isFavorite={favoritesSet.has(props.activeSwitch.id)}
          bracketWinCount={props.bracketWinnerMap?.get(props.activeSwitch.id) ?? 0}
          compareSlotMap={props.compareSlotMap}
          activeSurprise={props.activeSurprise}
          showCostPredictor={props.showCostPredictor}
          hasPrev={activeIdx > 0}
          hasNext={activeIdx >= 0 && activeIdx < filteredSwitches.length - 1}
          onStepSwitch={handleStepSwitch}
          onChangeBaseline={props.onChangeBaseline}
          onChangeMods={props.onChangeMods}
          onSavePreset={props.onSavePreset}
          onDeletePreset={props.onDeletePreset}
          onSelectSwitch={props.onSelectSwitch}
          onSelectProvider={props.onSelectProvider}
          onAudition={props.onAudition}
          onTypingBurst={props.onTypingBurst}
          onStemDown={props.onStemDown}
          onStemUp={props.onStemUp}
          onToggleFavorite={props.onToggleFavorite}
          onRemoveWinner={props.onRemoveWinner}
          onToggleCompare={props.onToggleCompare}
          onSurpriseMe={props.onSurpriseMe}
          onSaveSurprisePreset={props.onSaveSurprisePreset}
          onDismissSurprise={props.onDismissSurprise}
          onOpenVisualGuide={props.onOpenVisualGuide}
        />
      )}

      {props.dedupe && auditModal.open && (
        <AdvancedDuplicateAuditModal
          open={auditModal.open}
          initialQuery={auditModal.query}
          clusters={props.dedupe.clusters}
          culledSwitches={props.dedupe.switches}
          rawCount={props.dedupe.rawCount}
          culledCount={props.dedupe.culledCount}
          onSelectSwitch={(id) => {
            const target = props.switches.find((x) => x.id === id);
            props.onSelectSwitch(id);
            if (target) props.onAudition(target);
            props.onOpenDrawer();
          }}
          onComparePair={props.onComparePair}
          onClose={() => setAuditModal({ open: false, query: '' })}
        />
      )}

      {quarantineAuditOpen && (
        <QuarantineAuditModal
          open={quarantineAuditOpen}
          entries={quarantinedAuditEntries}
          totalPoolCount={sourceCatalog.length}
          includeQuarantined={filters.includeQuarantined}
          onToggleIncludeQuarantined={() => setFilters((p) => ({ ...p, includeQuarantined: !p.includeQuarantined }))}
          onAuditionDsp={(sw) => {
            props.onSelectSwitch(sw.id);
            props.onAudition(sw, 'switchlab-dsp');
          }}
          onInspectSwitch={(sw) => {
            props.onSelectSwitch(sw.id);
            props.onAudition(sw, 'switchlab-dsp');
            props.onOpenDrawer();
          }}
          onClose={() => setQuarantineAuditOpen(false)}
        />
      )}
    </div>
  );
}

function ScrollTopFloatingButton({ targetRef, hidden }: { targetRef: RefObject<HTMLElement | null>; hidden: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      const next = window.scrollY > 560;
      setVisible((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible || hidden) return null;

  return (
    <button
      type="button"
      onClick={() => targetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      className="fixed bottom-16 md:bottom-6 right-4 z-30 px-3.5 py-2 min-h-[40px] rounded-full bg-surface border border-line-strong text-xs font-medium text-ink studio-float-shadow hover:border-amber-accent flex items-center gap-1.5"
    >
      <ArrowUp className="w-3.5 h-3.5 text-amber-accent" />
      Top
    </button>
  );
}
