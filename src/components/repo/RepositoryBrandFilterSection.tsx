import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { FilterChipButton } from './FilterChipButton';

interface RepositoryBrandFilterSectionProps {
  brands: Array<{ brand: string; count: number }>;
  selectedBrands: string[];
  onToggleBrand: (brand: string) => void;
}

export function RepositoryBrandFilterSection({
  brands,
  selectedBrands,
  onToggleBrand,
}: RepositoryBrandFilterSectionProps) {
  const [brandQuery, setBrandQuery] = useState('');
  const [expanded, setExpanded] = useState(false);

  const visibleBrands = useMemo(() => {
    const q = brandQuery.trim().toLowerCase();
    const matched = q ? brands.filter((b) => b.brand.toLowerCase().includes(q)) : brands;
    if (q || expanded) return matched.slice(0, 48);
    const top = matched.slice(0, 12);
    const seen = new Set(top.map((b) => b.brand));
    for (const sel of selectedBrands) {
      if (!seen.has(sel)) {
        const entry = brands.find((b) => b.brand === sel) ?? { brand: sel, count: 0 };
        top.unshift(entry);
        seen.add(sel);
      }
    }
    return top;
  }, [brands, selectedBrands, brandQuery, expanded]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-subtle flex items-center gap-1.5">
          <span>Brands</span>
          {selectedBrands.length > 0 && (
            <span className="font-mono text-amber-accent">({selectedBrands.length})</span>
          )}
        </span>
        <div className="relative w-full sm:w-52">
          <Search className="w-3 h-3 text-subtle absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={brandQuery}
            onChange={(e) => setBrandQuery(e.target.value)}
            placeholder="Find brand..."
            aria-label="Filter brand list"
            className="w-full pl-7 pr-6 py-1 text-base sm:text-[11px] rounded-md bg-surface border border-line text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
          />
          {brandQuery && (
            <button
              type="button"
              onClick={() => setBrandQuery('')}
              aria-label="Clear brand search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-subtle hover:text-ink"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {visibleBrands.length === 0 ? (
          <span className="text-[11px] text-subtle py-1">No matching brands.</span>
        ) : (
          visibleBrands.map((b) => (
            <FilterChipButton
              key={b.brand}
              label={b.brand}
              count={b.count}
              active={selectedBrands.includes(b.brand)}
              onClick={() => onToggleBrand(b.brand)}
            />
          ))
        )}
        {!brandQuery && brands.length > 12 && (
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="px-2 py-1 text-[11px] font-medium text-amber-accent hover:text-amber-tint whitespace-nowrap"
          >
            {expanded ? 'Show less' : `+${Math.min(36, brands.length - 12)} more`}
          </button>
        )}
      </div>
    </div>
  );
}
