import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../../data/switches';
import { useVirtualGrid } from '../../hooks/useVirtualGrid';
import type { ModRackState, SoundProfile, SwitchProfile, SwitchType } from '../../types/switch';
import { SwitchPickerCard } from './SwitchPickerCard';
import { SwitchPickerFilters, type PickerSortOption } from './SwitchPickerFilters';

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
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollBodyRef.current?.scrollTo({ top: 0 });
  }, [query, typeFilter, soundFilter, sortBy, open]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const pickerHaystack = useMemo(() => {
    const map = new Map<string, string>();
    for (const sw of switches) {
      map.set(sw.id, `${sw.name}\0${sw.brand}\0${sw.stemMaterial}\0${sw.topHousing}\0${sw.bottomHousing}\0${sw.soundProfile}`.toLowerCase());
    }
    return map;
  }, [switches]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = switches.filter((sw) => {
      if (typeFilter !== 'all' && sw.type !== typeFilter) return false;
      if (soundFilter !== 'all' && sw.soundProfile !== soundFilter) return false;
      if (!q) return true;
      return (pickerHaystack.get(sw.id) || '').includes(q);
    });
    if (sortBy === 'featured') return list;
    return [...list].sort((a, b) =>
      sortBy === 'weight-light' ? a.bottomOutForce - b.bottomOutForce
        : sortBy === 'weight-heavy' ? b.bottomOutForce - a.bottomOutForce
          : a.acousticSignature.fundamentalHz - b.acousticSignature.fundamentalHz
    );
  }, [switches, pickerHaystack, query, typeFilter, soundFilter, sortBy]);

  const vGrid = useVirtualGrid<HTMLDivElement>({
    itemCount: open ? filtered.length : 0,
    estimatedRowHeight: 214,
    gap: 12,
    overscanRows: 3,
    scrollContainerRef: scrollBodyRef,
    breakpoints: { twoCol: 540, threeCol: 820 },
  });

  if (!open) return null;

  const visibleItems = filtered.slice(vGrid.startIndex, vGrid.endIndex);
  const previewMods = mods || DEFAULT_MOD_RACK;

  return (
    <div className="fixed inset-0 z-50 isolate bg-black/72 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl h-[96dvh] sm:h-[88dvh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden studio-float-shadow glow-border-focal min-w-0"
      >
        <div className="sm:hidden w-9 h-1 rounded-full bg-subtle/40 mx-auto mt-1.5 shrink-0" aria-hidden="true" />
        <div className="flex items-start justify-between gap-2.5 px-3.5 sm:px-5 py-2.5 sm:py-3.5 border-b border-line bg-canvas min-w-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-ink leading-snug break-words">{title}</h3>
            {subtitle && <p className="text-[11px] sm:text-xs text-muted mt-0.5 leading-snug line-clamp-2 sm:line-clamp-none">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close switch browser" className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] -mr-1.5 -mt-1 flex items-center justify-center rounded-lg text-muted hover:text-ink shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3.5 sm:px-5 pt-2.5 pb-1.5 border-b border-line-soft min-w-0">
          <SwitchPickerFilters
            switches={switches} query={query} typeFilter={typeFilter} soundFilter={soundFilter} sortBy={sortBy}
            filteredCount={filtered.length} onQueryChange={setQuery} onTypeChange={setTypeFilter}
            onSoundChange={setSoundFilter} onSortChange={setSortBy}
          />
        </div>

        <div ref={scrollBodyRef} className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-5 py-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] min-w-0">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2 border border-line rounded-xl bg-canvas">
              <p className="text-sm text-ink-3">No switches match those filters.</p>
              <button type="button" onClick={() => { setQuery(''); setTypeFilter('all'); setSoundFilter('all'); }} className="px-3 py-1.5 text-xs font-medium rounded-lg border border-line-strong text-amber-accent hover:border-amber-accent">
                Reset Filters
              </button>
            </div>
          ) : (
            <div ref={vGrid.containerRef} className="relative w-full" style={{ minHeight: `${vGrid.totalHeight}px` }}>
              <div
                className="grid gap-3"
                style={{
                  transform: `translateY(${vGrid.offsetY}px)`,
                  gridTemplateColumns: `repeat(${vGrid.columns}, minmax(0, 1fr))`,
                }}
              >
                {visibleItems.map((sw) => {
                  const hasShared = !targetProviderId || sw.providers.some((p) => p.providerId === targetProviderId);
                  const sourceNote = targetProviderId && targetProviderId !== 'switchlab-dsp' && !hasShared
                    ? (lockSameProvider ? 'Differs from Slot A · Compare will auto-match or use DSP' : 'Different recording source from Slot A')
                    : undefined;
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
