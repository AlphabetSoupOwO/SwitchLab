import { useEffect, useMemo, useRef, useState } from 'react';
import type { SurpriseModRecipe } from '../data/surpriseModPool';
import type { BaselineId, ComplexityLevel, ModRackState, SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import type { DedupeCatalogResult } from '../utils/switchDeduplicator';
import { filterAndSortSwitches, findSimilarSwitches } from '../utils/switchFiltering';
import { AdvancedDuplicateAuditModal } from './advanced/AdvancedDuplicateAuditModal';
import { AdvancedDuplicateBar } from './advanced/AdvancedDuplicateBar';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { CatalogAcousticMap } from './repo/CatalogAcousticMap';
import { RepositoryFilterBar, type SortOption } from './repo/RepositoryFilterBar';
import { RepositoryPageBar, type PageSizeOption } from './repo/RepositoryPageBar';
import { RepositoryPagination } from './repo/RepositoryPagination';
import { RepositorySpotlight } from './repo/RepositorySpotlight';
import { SwitchGridCard } from './repo/SwitchGridCard';

interface RepositorySectionProps {
  switches: SwitchProfile[];
  rawSwitches?: SwitchProfile[];
  dedupe?: DedupeCatalogResult;
  activeSwitch: SwitchProfile;
  activeProviderId: string;
  favorites: string[];
  compareSlotAId: string;
  compareSlotBId: string;
  complexity: ComplexityLevel;
  mods: ModRackState;
  baselineId: BaselineId;
  activeSurprise?: SurpriseModRecipe | null;
  showCostPredictor?: boolean;
  onChangeBaseline: (id: BaselineId) => void;
  onToggleBypass: () => void;
  onApplyMods?: (next: ModRackState, sw: SwitchProfile) => void;
  onSelectSwitch: (id: string) => void;
  onSelectProvider: (providerId: string) => void;
  onAudition: (sw: SwitchProfile, providerId?: string) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string) => void;
  onToggleFavorite: (id: string) => void;
  onAssignCompareA: (id: string) => void;
  onAssignCompareB: (id: string) => void;
  onComparePair?: (aId: string, bId: string) => void;
  onSurpriseMe?: () => void;
  onSaveSurprisePreset?: (recipe: SurpriseModRecipe) => void;
  onDismissSurprise?: () => void;
  lockedExtendedCount?: number;
  onUnlockExtended?: () => Promise<void>;
  onOpenSources?: () => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function RepositorySection(props: RepositorySectionProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<SwitchType | 'all'>('all');
  const [soundFilter, setSoundFilter] = useState<SoundProfile | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [showTechDetails, setShowTechDetails] = useState(props.complexity === 'pro' || props.complexity === 'advanced');
  const [showExtraFilters, setShowExtraFilters] = useState(props.complexity === 'pro' || props.complexity === 'advanced');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSizeOption>(24);
  const [unlocking, setUnlocking] = useState(false);
  const [culledOnly, setCulledOnly] = useState(false);
  const [showRawUnculled, setShowRawUnculled] = useState(false);
  const [auditModal, setAuditModal] = useState<{ open: boolean; query: string }>({ open: false, query: '' });
  const catalogTopRef = useRef<HTMLElement | null>(null);

  const isAdvanced = props.complexity === 'advanced';
  const activeShowRaw = isAdvanced && showRawUnculled && Boolean(props.rawSwitches?.length);
  const activeCulledOnly = isAdvanced && culledOnly && !activeShowRaw;
  const sourceCatalog = activeShowRaw && props.rawSwitches ? props.rawSwitches : props.switches;

  useEffect(() => { setCurrentPage(1); }, [query, typeFilter, soundFilter, favoritesOnly, sortBy, pageSize, activeCulledOnly, activeShowRaw]);
  useEffect(() => {
    setShowTechDetails(props.complexity === 'pro' || props.complexity === 'advanced');
    setShowExtraFilters(props.complexity !== 'simple');
    if (props.complexity === 'simple') setViewMode('grid');
    if (props.complexity !== 'advanced') {
      setCulledOnly(false);
      setShowRawUnculled(false);
      setAuditModal({ open: false, query: '' });
    }
  }, [props.complexity]);

  const filteredSwitches = useMemo(() => {
    const base = filterAndSortSwitches(sourceCatalog, query, typeFilter, soundFilter, favoritesOnly, props.favorites, sortBy);
    if (!activeCulledOnly || !props.dedupe) return base;
    return base.filter((sw) => props.dedupe!.clusterByWinnerId.has(sw.id));
  }, [sourceCatalog, query, typeFilter, soundFilter, favoritesOnly, props.favorites, sortBy, activeCulledOnly, props.dedupe]);

  const totalPages = Math.max(1, Math.ceil(filteredSwitches.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(filteredSwitches.length, startIndex + pageSize);
  const pagedSwitches = useMemo(() => filteredSwitches.slice(startIndex, endIndex), [filteredSwitches, startIndex, endIndex]);

  const activeSwitchPage = useMemo(() => {
    const idx = filteredSwitches.findIndex((sw) => sw.id === props.activeSwitch.id);
    return idx >= 0 ? Math.floor(idx / pageSize) + 1 : null;
  }, [filteredSwitches, props.activeSwitch.id, pageSize]);

  const similarSwitches = useMemo(() => findSimilarSwitches(props.switches, props.activeSwitch), [props.switches, props.activeSwitch]);
  const activeProvider = props.activeSwitch.providers.find((p) => p.providerId === props.activeProviderId) || props.activeSwitch.providers[0];

  const handlePageChange = (nextPage: number, scrollTop = false) => {
    setCurrentPage(Math.max(1, Math.min(totalPages, nextPage)));
    if (scrollTop) catalogTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleUnlockExtended = async () => {
    if (!props.onUnlockExtended || unlocking) return;
    setUnlocking(true);
    try { await props.onUnlockExtended(); } finally { setUnlocking(false); }
  };

  return (
    <div className="space-y-6">
      <RepositorySpotlight
        allSwitches={props.switches}
        activeSwitch={props.activeSwitch} activeProvider={activeProvider}
        dedupeCluster={isAdvanced ? props.dedupe?.clusterByWinnerId.get(props.activeSwitch.id) : undefined}
        similarSwitches={similarSwitches}
        mods={props.mods} baselineId={props.baselineId} complexity={props.complexity} isFavorite={props.favorites.includes(props.activeSwitch.id)}
        isCompareA={props.compareSlotAId === props.activeSwitch.id} isCompareB={props.compareSlotBId === props.activeSwitch.id}
        showTechDetails={showTechDetails} activeSurprise={props.activeSurprise} showCostPredictor={props.showCostPredictor}
        onChangeBaseline={props.onChangeBaseline} onToggleBypass={props.onToggleBypass} onApplyMods={props.onApplyMods}
        onToggleTechDetails={() => setShowTechDetails((p) => !p)} onSelectSwitch={props.onSelectSwitch}
        onSelectProvider={props.onSelectProvider} onAudition={props.onAudition} onTypingBurst={props.onTypingBurst}
        onToggleFavorite={props.onToggleFavorite} onAssignCompareA={props.onAssignCompareA} onAssignCompareB={props.onAssignCompareB}
        onSurpriseMe={props.onSurpriseMe} onSaveSurprisePreset={props.onSaveSurprisePreset} onDismissSurprise={props.onDismissSurprise}
        onOpenVisualGuide={props.onOpenVisualGuide}
      />

      <section ref={catalogTopRef} className="space-y-3 scroll-mt-20">
        <RepositoryFilterBar
          query={query} typeFilter={typeFilter} soundFilter={soundFilter} favoritesOnly={favoritesOnly}
          favoritesCount={props.favorites.length} sortBy={sortBy} showExtraFilters={showExtraFilters}
          viewMode={viewMode} filteredCount={filteredSwitches.length} totalCount={sourceCatalog.length}
          isSimple={props.complexity === 'simple'}
          onQueryChange={setQuery} onTypeChange={setTypeFilter} onSoundChange={setSoundFilter}
          onToggleFavoritesOnly={() => setFavoritesOnly((p) => !p)} onSortChange={setSortBy}
          onToggleExtraFilters={() => setShowExtraFilters((p) => !p)} onViewModeChange={setViewMode}
        />

        {isAdvanced && props.dedupe && (
          <AdvancedDuplicateBar
            rawCount={props.dedupe.rawCount}
            uniqueCount={props.dedupe.switches.length}
            culledCount={props.dedupe.culledCount}
            clusterCount={props.dedupe.clusters.length}
            culledOnly={activeCulledOnly}
            showRawUnculled={activeShowRaw}
            onToggleCulledOnly={() => setCulledOnly((p) => !p)}
            onToggleShowRaw={() => setShowRawUnculled((p) => !p)}
            onOpenAudit={() => setAuditModal({ open: true, query: '' })}
          />
        )}

        {(props.lockedExtendedCount ?? 0) > 0 && props.onUnlockExtended && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-lg bg-surface border border-line text-xs">
            <span className="text-muted">
              <span className="font-mono tabular-nums text-ink">{props.switches.length}</span> switches loaded from verified defaults · <span className="font-mono tabular-nums text-cyan-accent">{props.lockedExtendedCount}</span> extended community scrapers available (+2,000 curves &amp; WAV packs)
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {props.onOpenSources && (
                <button type="button" onClick={props.onOpenSources} className="px-3 py-1.5 rounded border border-line-strong text-ink-3 hover:text-ink whitespace-nowrap">
                  Manage Sources
                </button>
              )}
              <button
                type="button" disabled={unlocking} onClick={handleUnlockExtended}
                className="px-3 py-1.5 rounded bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold hover:bg-[#155E75] dark:hover:bg-[#22D3EE] disabled:opacity-50 whitespace-nowrap"
              >
                {unlocking ? 'Unlocking Scrapers...' : 'Unlock Extended Scrapers'}
              </button>
            </div>
          </div>
        )}

        {filteredSwitches.length === 0 ? (
          <div className="bg-surface border border-line rounded-lg p-10 text-center space-y-2">
            <p className="text-sm text-ink-3">No switches match your current search or filters.</p>
            <button type="button" onClick={() => { setQuery(''); setTypeFilter('all'); setSoundFilter('all'); setFavoritesOnly(false); }} className="px-3 py-1.5 text-xs font-medium rounded bg-panel border border-line-strong text-amber-accent hover:border-[#F59E0B]">
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'map' ? (
          <CatalogAcousticMap
            switches={filteredSwitches}
            activeSwitchId={props.activeSwitch.id}
            onSelectSwitch={(sw) => { props.onSelectSwitch(sw.id); props.onAudition(sw); }}
          />
        ) : (
          <>
            <RepositoryPageBar
              currentPage={safePage} totalPages={totalPages} pageSize={pageSize}
              totalItems={filteredSwitches.length} startIndex={startIndex} endIndex={endIndex}
              isSimple={props.complexity === 'simple'} activeSwitchPage={activeSwitchPage}
              onPageChange={(p) => handlePageChange(p, false)} onPageSizeChange={setPageSize}
            />
            <div className="grid grid-cols-1 @xl/workspace:grid-cols-2 @4xl/workspace:grid-cols-3 gap-4">
              {pagedSwitches.map((sw) => {
                const dupCount = isAdvanced && !activeShowRaw ? (props.dedupe?.clusterByWinnerId.get(sw.id)?.culled.length ?? 0) : 0;
                return (
                  <SwitchGridCard
                    key={activeShowRaw ? `${sw.id}-${sw.sourceOrigin}` : sw.id}
                    sw={sw} isSelected={sw.id === props.activeSwitch.id}
                    isA={sw.id === props.compareSlotAId} isB={sw.id === props.compareSlotBId}
                    isFavorite={props.favorites.includes(sw.id)} complexity={props.complexity}
                    showCostPredictor={props.showCostPredictor}
                    culledDupCount={dupCount}
                    onInspectDuplicates={dupCount > 0 ? () => setAuditModal({ open: true, query: sw.name }) : undefined}
                    onSelect={() => { props.onSelectSwitch(sw.id); props.onAudition(sw); }}
                    onAudition={() => { props.onSelectSwitch(sw.id); props.onAudition(sw); }}
                    onTypingBurst={props.onTypingBurst ? () => { props.onSelectSwitch(sw.id); props.onTypingBurst!(sw); } : undefined}
                    onAssignA={() => props.onAssignCompareA(sw.id)} onAssignB={() => props.onAssignCompareB(sw.id)}
                    onToggleFavorite={() => props.onToggleFavorite(sw.id)}
                  />
                );
              })}
            </div>
            <RepositoryPagination
              currentPage={safePage} totalPages={totalPages}
              onPageChange={(p) => handlePageChange(p, true)}
            />
          </>
        )}
      </section>

      {isAdvanced && props.dedupe && (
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
          }}
          onComparePair={props.onComparePair}
          onClose={() => setAuditModal({ open: false, query: '' })}
        />
      )}
    </div>
  );
}
