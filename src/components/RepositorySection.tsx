import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowUp } from 'lucide-react';
import type { SurpriseModRecipe } from '../data/surpriseModPool';
import { useVirtualGrid } from '../hooks/useVirtualGrid';
import type { BaselineId, ModRackState, SavedModPreset, SoundProfile, SwitchProfile, SwitchType } from '../types/switch';
import type { DedupeCatalogResult } from '../utils/switchDeduplicator';
import { filterAndSortSwitches } from '../utils/switchFiltering';
import { AdvancedDuplicateAuditModal } from './advanced/AdvancedDuplicateAuditModal';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { CatalogAcousticMap } from './repo/CatalogAcousticMap';
import { RepositoryFilterBar, type SortOption } from './repo/RepositoryFilterBar';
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
}

export function RepositorySection(props: RepositorySectionProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<SwitchType | 'all'>('all');
  const [soundFilter, setSoundFilter] = useState<SoundProfile | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [unlocking, setUnlocking] = useState(false);
  const [culledOnly, setCulledOnly] = useState(false);
  const [showRawUnculled, setShowRawUnculled] = useState(false);
  const [auditModal, setAuditModal] = useState<{ open: boolean; query: string }>({ open: false, query: '' });
  const catalogTopRef = useRef<HTMLElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const activeShowRaw = showRawUnculled && Boolean(props.rawSwitches?.length);
  const activeCulledOnly = culledOnly && !activeShowRaw;
  const sourceCatalog = activeShowRaw && props.rawSwitches ? props.rawSwitches : props.switches;
  const favoritesSet = useMemo(() => new Set(props.favorites), [props.favorites]);

  const filteredSwitches = useMemo(() => {
    const base = filterAndSortSwitches(sourceCatalog, query, typeFilter, soundFilter, favoritesOnly, props.favorites, sortBy);
    if (!activeCulledOnly || !props.dedupe) return base;
    return base.filter((sw) => props.dedupe!.clusterByWinnerId.has(sw.id));
  }, [sourceCatalog, query, typeFilter, soundFilter, favoritesOnly, props.favorites, sortBy, activeCulledOnly, props.dedupe]);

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
          query={query} typeFilter={typeFilter} soundFilter={soundFilter} favoritesOnly={favoritesOnly}
          favoritesCount={props.favorites.length} sortBy={sortBy} viewMode={viewMode}
          filteredCount={filteredSwitches.length} totalCount={sourceCatalog.length}
          rawCount={props.dedupe?.rawCount ?? sourceCatalog.length}
          culledCount={props.dedupe?.culledCount ?? 0}
          culledOnly={activeCulledOnly}
          showRawUnculled={activeShowRaw}
          onQueryChange={setQuery} onTypeChange={setTypeFilter} onSoundChange={setSoundFilter}
          onToggleFavoritesOnly={() => setFavoritesOnly((p) => !p)} onSortChange={setSortBy}
          onViewModeChange={setViewMode}
          onToggleCulledOnly={() => setCulledOnly((p) => !p)}
          onToggleShowRaw={() => setShowRawUnculled((p) => !p)}
          onOpenDuplicateAudit={() => setAuditModal({ open: true, query: '' })}
          onSurpriseMe={() => {
            props.onSurpriseMe?.();
            props.onOpenDrawer();
          }}
        />

        {(props.lockedExtendedCount ?? 0) > 0 && props.onUnlockExtended && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 rounded-xl bg-surface border border-line text-xs studio-card">
            <span className="text-muted">
              <span className="font-mono tabular-nums text-ink">{props.switches.length}</span> curated switches loaded · <span className="font-mono tabular-nums text-ink-2">{props.lockedExtendedCount}</span> extended community archives available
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
          <div className="bg-surface border border-line rounded-xl p-10 text-center space-y-2">
            <p className="text-sm text-ink-3">No switches match your current search or filters.</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setTypeFilter('all'); setSoundFilter('all'); setFavoritesOnly(false); }}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-canvas border border-line-strong text-amber-accent hover:border-amber-accent"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'map' ? (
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
                    showCostPredictor={props.showCostPredictor}
                    culledDupCount={dupCount}
                    onInspectDuplicates={dupCount > 0 ? handleInspectDuplicates : undefined}
                    onSelect={handleCardSelect}
                    onAudition={handleCardAudition}
                    onTypingBurst={props.onTypingBurst ? handleCardBurst : undefined}
                    onToggleCompare={handleCardToggleCompare}
                    onToggleFavorite={handleCardFavorite}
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
          allSwitches={props.switches}
          activeSwitch={props.activeSwitch}
          activeProvider={activeProvider}
          dedupeCluster={props.dedupe?.clusterByWinnerId.get(props.activeSwitch.id)}
          mods={props.mods}
          savedPresets={props.savedPresets}
          baselineId={props.baselineId}
          isFavorite={favoritesSet.has(props.activeSwitch.id)}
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
