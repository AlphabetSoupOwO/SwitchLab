import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';

export type PageSizeOption = 12 | 24 | 48;

interface RepositoryPageBarProps {
  currentPage: number;
  totalPages: number;
  pageSize: PageSizeOption;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  isSimple?: boolean;
  activeSwitchPage: number | null;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: PageSizeOption) => void;
}

export function RepositoryPageBar({
  currentPage, totalPages, pageSize, totalItems, startIndex, endIndex,
  isSimple, activeSwitchPage, onPageChange, onPageSizeChange,
}: RepositoryPageBarProps) {
  if (totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface border border-line text-xs min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
        <span className="flex items-center gap-1.5 font-mono tabular-nums text-ink font-medium whitespace-nowrap">
          <BookOpen className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          Page {currentPage} of {totalPages}
        </span>
        <span className="text-subtle hidden min-[400px]:inline" aria-hidden="true">·</span>
        <span className="font-mono tabular-nums text-muted whitespace-nowrap">
          {startIndex + 1}–{endIndex} of {totalItems} switches
        </span>
        {activeSwitchPage && activeSwitchPage !== currentPage && (
          <button
            type="button"
            onClick={() => onPageChange(activeSwitchPage)}
            className="px-2 py-0.5 rounded-md border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 transition-colors whitespace-nowrap"
          >
            Active on p.{activeSwitchPage}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 max-w-full">
        {!isSimple && (
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-canvas border border-line" role="group" aria-label="Switches per page">
            {([12, 24, 48] as PageSizeOption[]).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onPageSizeChange(size)}
                className={`px-2 py-1 rounded-md font-mono text-[11px] tabular-nums transition-colors ${
                  pageSize === size ? 'bg-amber-soft text-amber-tint font-semibold' : 'text-muted hover:text-ink'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              aria-label="Previous page"
              className="px-2.5 py-1 rounded-lg border border-line bg-canvas text-ink-3 hover:border-amber-mid disabled:opacity-35 disabled:pointer-events-none flex items-center gap-1 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              aria-label="Next page"
              className="px-2.5 py-1 rounded-lg border border-line bg-canvas text-ink-3 hover:border-amber-mid disabled:opacity-35 disabled:pointer-events-none flex items-center gap-1 whitespace-nowrap"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
