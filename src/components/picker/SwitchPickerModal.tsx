import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../../data/switches';
import type { ModRackState, SoundProfile, SwitchProfile, SwitchType } from '../../types/switch';
import { SwitchPickerCard } from './SwitchPickerCard';
import { SwitchPickerFilters, type PickerSortOption } from './SwitchPickerFilters';

const PAGE_SIZE = 18;

interface SwitchPickerModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  switches: SwitchProfile[];
  selectedSwitchId: string;
  mods?: ModRackState;
  targetProviderId?: string;
  lockSameProvider?: boolean;
  showCostPredictor?: boolean;
  onSelect: (switchId: string) => void;
  onClose: () => void;
}

export function SwitchPickerModal({
  open, title, subtitle, switches, selectedSwitchId, mods, targetProviderId, lockSameProvider, showCostPredictor = false, onSelect, onClose,
}: SwitchPickerModalProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<SwitchType | 'all'>('all');
  const [soundFilter, setSoundFilter] = useState<SoundProfile | 'all'>('all');
  const [sortBy, setSortBy] = useState<PickerSortOption>('featured');
  const [page, setPage] = useState(1);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { setPage(1); }, [query, typeFilter, soundFilter, sortBy, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = switches.filter((sw) => {
      if (typeFilter !== 'all' && sw.type !== typeFilter) return false;
      if (soundFilter !== 'all' && sw.soundProfile !== soundFilter) return false;
      if (!q) return true;
      return [sw.name, sw.brand, sw.stemMaterial, sw.topHousing, sw.bottomHousing, sw.soundProfile, sw.description]
        .some((f) => f.toLowerCase().includes(q));
    });
    if (sortBy === 'featured') return list;
    return [...list].sort((a, b) =>
      sortBy === 'weight-light' ? a.bottomOutForce - b.bottomOutForce
        : sortBy === 'weight-heavy' ? b.bottomOutForce - a.bottomOutForce
          : a.acousticSignature.fundamentalHz - b.acousticSignature.fundamentalHz
    );
  }, [switches, query, typeFilter, soundFilter, sortBy]);

  if (!open) return null;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const endIdx = Math.min(filtered.length, startIdx + PAGE_SIZE);
  const pagedItems = filtered.slice(startIdx, endIdx);
  const previewMods = mods || DEFAULT_MOD_RACK;

  const goPage = (next: number) => {
    setPage(Math.max(1, Math.min(totalPages, next)));
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[94dvh] sm:max-h-[88dvh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-lg flex flex-col overflow-hidden shadow-2xl min-w-0"
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-subtle/40 mx-auto mt-2.5 shrink-0" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-line bg-canvas min-w-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-ink leading-snug break-words">{title}</h3>
            {subtitle && <p className="text-xs text-muted mt-0.5 leading-relaxed">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close switch browser" className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-lg text-muted hover:text-ink shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-5 pt-3 sm:pt-4 space-y-2.5 min-w-0">
          <SwitchPickerFilters
            switches={switches} query={query} typeFilter={typeFilter} soundFilter={soundFilter} sortBy={sortBy}
            filteredCount={filtered.length} onQueryChange={setQuery} onTypeChange={setTypeFilter}
            onSoundChange={setSoundFilter} onSortChange={setSortBy}
          />
          {filtered.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-xs min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums text-muted min-w-0">
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <BookOpen className="w-3.5 h-3.5 text-amber-accent shrink-0" />
                  <span>Page <strong className="text-ink">{safePage}</strong> of {totalPages}</span>
                </span>
                <span className="text-subtle hidden min-[400px]:inline" aria-hidden="true">·</span>
                <span className="whitespace-nowrap">{startIdx + 1}–{endIdx} of {filtered.length}</span>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" disabled={safePage <= 1} onClick={() => goPage(safePage - 1)} className="px-2.5 py-1.5 sm:py-1 rounded border border-line bg-canvas text-ink-3 hover:border-[#F59E0B] disabled:opacity-35 flex items-center gap-1 whitespace-nowrap">
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0" /> Prev
                  </button>
                  <button type="button" disabled={safePage >= totalPages} onClick={() => goPage(safePage + 1)} className="px-2.5 py-1.5 sm:py-1 rounded border border-line bg-canvas text-ink-3 hover:border-[#F59E0B] disabled:opacity-35 flex items-center gap-1 whitespace-nowrap">
                    Next <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div ref={scrollBodyRef} className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-5 py-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 min-w-0">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2 border border-line rounded-lg bg-canvas">
              <p className="text-sm text-ink-3">No switches match those filters.</p>
              <button type="button" onClick={() => { setQuery(''); setTypeFilter('all'); setSoundFilter('all'); }} className="px-3 py-1.5 text-xs font-medium rounded border border-line-strong text-amber-accent hover:border-[#F59E0B]">
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 min-w-0">
                {pagedItems.map((sw) => {
                  const hasShared = !targetProviderId || sw.providers.some((p) => p.providerId === targetProviderId);
                  const sourceNote = !lockSameProvider && targetProviderId && !hasShared ? 'Different recording source from Slot A' : undefined;
                  return (
                    <SwitchPickerCard
                      key={sw.id} sw={sw} isSelected={sw.id === selectedSwitchId} sourceNote={sourceNote}
                      showCostPredictor={showCostPredictor}
                      onPreviewSound={() => acousticEngine.playAuditionCycle(sw, previewMods, sw.providers[0])}
                      onSelect={() => { onSelect(sw.id); onClose(); }}
                    />
                  );
                })}
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-center sm:justify-between gap-2 pt-2 border-t border-line text-xs min-w-0">
                  <button type="button" disabled={safePage <= 1} onClick={() => goPage(1)} className="hidden sm:inline-flex px-2.5 py-1.5 rounded border border-line bg-canvas text-muted hover:text-ink disabled:opacity-35 whitespace-nowrap">First</button>
                  <div className="flex items-center justify-between sm:justify-center w-full sm:w-auto gap-2 min-w-0">
                    <button type="button" disabled={safePage <= 1} onClick={() => goPage(safePage - 1)} className="px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded border border-line-strong bg-canvas text-ink-3 hover:border-[#F59E0B] disabled:opacity-35 flex items-center gap-1 whitespace-nowrap">
                      <ChevronLeft className="w-3.5 h-3.5 shrink-0" /> Prev <span className="hidden sm:inline">Page</span>
                    </button>
                    <span className="font-mono tabular-nums text-muted whitespace-nowrap">
                      Page <strong className="text-ink">{safePage}</strong> of {totalPages}
                    </span>
                    <button type="button" disabled={safePage >= totalPages} onClick={() => goPage(safePage + 1)} className="px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 rounded border border-line-strong bg-canvas text-ink-3 hover:border-[#F59E0B] disabled:opacity-35 flex items-center gap-1 whitespace-nowrap">
                      Next <span className="hidden sm:inline">Page</span> <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                  <button type="button" disabled={safePage >= totalPages} onClick={() => goPage(totalPages)} className="hidden sm:inline-flex px-2.5 py-1.5 rounded border border-line bg-canvas text-muted hover:text-ink disabled:opacity-35 whitespace-nowrap">Last</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
