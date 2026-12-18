import { useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface RepositoryPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function buildPageTokens(current: number, total: number): Array<number | 'ellipsis-l' | 'ellipsis-r'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const tokens: Array<number | 'ellipsis-l' | 'ellipsis-r'> = [1];
  const winStart = Math.max(2, current - 1);
  const winEnd = Math.min(total - 1, current + 1);
  if (winStart > 2) tokens.push('ellipsis-l');
  for (let p = winStart; p <= winEnd; p++) tokens.push(p);
  if (winEnd < total - 1) tokens.push('ellipsis-r');
  tokens.push(total);
  return tokens;
}

export function RepositoryPagination({ currentPage, totalPages, onPageChange }: RepositoryPaginationProps) {
  const [jumpInput, setJumpInput] = useState('');
  if (totalPages <= 1) return null;

  const tokens = buildPageTokens(currentPage, totalPages);
  const handleJump = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpInput, 10);
    if (!Number.isFinite(parsed)) return;
    onPageChange(Math.max(1, Math.min(totalPages, parsed)));
    setJumpInput('');
  };

  return (
    <nav aria-label="Switch catalog pages" className="flex flex-col sm:flex-row items-center justify-between gap-3 px-3.5 sm:px-4 py-3 rounded-xl bg-surface border border-line text-xs">
      <div className="flex items-center gap-1 flex-wrap justify-center">
        <button
          type="button" disabled={currentPage <= 1} onClick={() => onPageChange(1)} aria-label="First page"
          className="hidden sm:inline-flex p-1.5 rounded-lg border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong disabled:opacity-35 disabled:pointer-events-none"
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)} aria-label="Previous page"
          className="min-h-[36px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-line bg-canvas text-ink-3 hover:border-amber-mid disabled:opacity-35 disabled:pointer-events-none flex items-center gap-1 whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> <span className="hidden xs:inline sm:inline">Prev</span>
        </button>

        {tokens.map((token) =>
          typeof token === 'number' ? (
            <button
              key={token} type="button" onClick={() => onPageChange(token)}
              aria-current={token === currentPage ? 'page' : undefined}
              className={`min-w-[34px] min-h-[36px] sm:min-w-[32px] sm:min-h-0 px-2 py-1.5 rounded-lg font-mono tabular-nums transition-colors ${
                token === currentPage
                  ? 'bg-cta text-cta-ink font-semibold'
                  : 'border border-line bg-canvas text-ink-3 hover:border-amber-mid'
              }`}
            >
              {token}
            </button>
          ) : (
            <span key={token} className="px-1 font-mono text-subtle select-none">…</span>
          )
        )}

        <button
          type="button" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)} aria-label="Next page"
          className="min-h-[36px] sm:min-h-0 px-2.5 py-1.5 rounded-lg border border-line bg-canvas text-ink-3 hover:border-amber-mid disabled:opacity-35 disabled:pointer-events-none flex items-center gap-1 whitespace-nowrap"
        >
          <span className="hidden xs:inline sm:inline">Next</span> <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button" disabled={currentPage >= totalPages} onClick={() => onPageChange(totalPages)} aria-label="Last page"
          className="hidden sm:inline-flex p-1.5 rounded-lg border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong disabled:opacity-35 disabled:pointer-events-none"
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <form onSubmit={handleJump} className="flex items-center gap-1.5 shrink-0">
        <label htmlFor="repo-page-jump" className="text-muted whitespace-nowrap">Go to page</label>
        <input
          id="repo-page-jump" type="number" min={1} max={totalPages} value={jumpInput}
          onChange={(e) => setJumpInput(e.target.value)} placeholder={String(currentPage)}
          className="w-14 px-2 py-1.5 sm:py-1 text-base sm:text-xs rounded-lg bg-canvas border border-line-strong text-center font-mono tabular-nums text-ink focus:outline-none focus:border-amber-accent"
        />
        <span className="font-mono text-subtle tabular-nums">/ {totalPages}</span>
        <button type="submit" className="min-h-[36px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg border border-line-strong bg-canvas text-ink-3 hover:border-amber-mid hover:text-ink">
          Go
        </button>
      </form>
    </nav>
  );
}
