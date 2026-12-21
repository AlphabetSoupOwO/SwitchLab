import { useEffect, useState } from 'react';
import { ChevronDown, Play, Star, Trash2, Trophy, X } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import { SwitchGlyph } from '../SwitchGlyph';

type ShelfTab = 'starred' | 'winners' | null;

interface RepositoryQuickShelfProps {
  starredSwitches: SwitchProfile[];
  winnerSwitches: Array<{ sw: SwitchProfile; wins: number }>;
  favoritesOnly: boolean;
  winnersOnly: boolean;
  onJumpToSwitch: (sw: SwitchProfile) => void;
  onAudition: (sw: SwitchProfile) => void;
  onRemoveStar: (switchId: string) => void;
  onRemoveWinner: (switchId: string) => void;
  onClearAllWinners: () => void;
  onToggleFavoritesFilter: () => void;
  onToggleWinnersFilter: () => void;
  onOpenCompareLab?: () => void;
}

export function RepositoryQuickShelf({
  starredSwitches, winnerSwitches, favoritesOnly, winnersOnly,
  onJumpToSwitch, onAudition, onRemoveStar, onRemoveWinner, onClearAllWinners,
  onToggleFavoritesFilter, onToggleWinnersFilter, onOpenCompareLab,
}: RepositoryQuickShelfProps) {
  const [openShelf, setOpenShelf] = useState<ShelfTab>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setConfirmClear(false);
  }, [openShelf, winnerSwitches.length]);

  const toggle = (tab: Exclude<ShelfTab, null>) => {
    setOpenShelf((prev) => (prev === tab ? null : tab));
  };

  return (
    <div className="rounded-xl border border-line bg-surface/80 overflow-hidden">
      <div className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[11px] font-medium text-subtle whitespace-nowrap hidden sm:inline">Quick jump</span>
          <button
            type="button"
            aria-expanded={openShelf === 'starred'}
            onClick={() => toggle('starred')}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
              openShelf === 'starred'
                ? 'bg-amber-soft text-amber-tint font-semibold'
                : 'text-ink-2 hover:text-ink hover:bg-canvas'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-amber-accent shrink-0" fill={starredSwitches.length > 0 ? 'currentColor' : 'none'} />
            <span>Starred</span>
            <span className="font-mono text-[11px] tabular-nums text-muted">{starredSwitches.length}</span>
            <ChevronDown className={`w-3 h-3 text-subtle transition-transform ${openShelf === 'starred' ? 'rotate-180' : ''}`} />
          </button>

          <span className="text-line-strong" aria-hidden="true">|</span>

          <button
            type="button"
            aria-expanded={openShelf === 'winners'}
            onClick={() => toggle('winners')}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors whitespace-nowrap ${
              openShelf === 'winners'
                ? 'bg-amber-soft text-amber-tint font-semibold'
                : 'text-ink-2 hover:text-ink hover:bg-canvas'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-accent shrink-0" />
            <span>Winners</span>
            <span className="font-mono text-[11px] tabular-nums text-muted">{winnerSwitches.length}</span>
            <ChevronDown className={`w-3 h-3 text-subtle transition-transform ${openShelf === 'winners' ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {openShelf === 'starred' && starredSwitches.length > 0 && (
            <button
              type="button"
              onClick={onToggleFavoritesFilter}
              className="text-[11px] font-medium text-amber-accent hover:underline whitespace-nowrap"
            >
              {favoritesOnly ? 'Show all in grid' : 'Filter grid to starred'}
            </button>
          )}
          {openShelf === 'winners' && winnerSwitches.length > 0 && (
            <>
              <button
                type="button"
                onClick={onToggleWinnersFilter}
                className="text-[11px] font-medium text-amber-accent hover:underline whitespace-nowrap"
              >
                {winnersOnly ? 'Show all in grid' : 'Filter grid to winners'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!confirmClear) { setConfirmClear(true); return; }
                  onClearAllWinners();
                  setConfirmClear(false);
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${
                  confirmClear ? 'text-rose-400 underline' : 'text-muted hover:text-ink'
                }`}
              >
                <Trash2 className="w-3 h-3" />
                {confirmClear ? 'Confirm clear' : 'Clear all'}
              </button>
            </>
          )}
        </div>
      </div>

      {openShelf === 'starred' && (
        <div className="px-3 pb-2.5 pt-2 border-t border-line-soft bg-canvas/50">
          {starredSwitches.length === 0 ? (
            <p className="text-xs text-muted py-1">No starred switches yet. Click the star icon on any card or switch drawer to pin it here.</p>
          ) : (
            <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {starredSwitches.map((sw) => (
                <div key={sw.id} className="flex items-center gap-2 pl-2 pr-1.5 py-1.5 rounded-lg border border-line bg-surface shrink-0 max-w-[260px]">
                  <button type="button" onClick={() => onJumpToSwitch(sw)} className="flex items-center gap-2 min-w-0 text-left hover:opacity-90">
                    <SwitchGlyph sw={sw} size={26} detailed={false} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate max-w-[130px]">{sw.name}</div>
                      <div className="text-[10px] text-muted truncate capitalize">{sw.brand} · {sw.type}</div>
                    </div>
                  </button>
                  <button type="button" onClick={() => onAudition(sw)} aria-label={`Play ${sw.name}`} className="p-1.5 rounded border border-amber-mid bg-amber-soft text-amber-tint hover:bg-cta hover:text-cta-ink shrink-0">
                    <Play className="w-3 h-3" fill="currentColor" />
                  </button>
                  <button type="button" onClick={() => onRemoveStar(sw.id)} aria-label={`Unstar ${sw.name}`} title="Remove star" className="p-1.5 rounded border border-line text-subtle hover:text-ink shrink-0">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {openShelf === 'winners' && (
        <div className="px-3 pb-2.5 pt-2 border-t border-line-soft bg-canvas/50">
          {winnerSwitches.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 py-1">
              <p className="text-xs text-muted">No Bracket Shootout winners saved yet. Finish a shootout in Compare Lab to save winners here.</p>
              {onOpenCompareLab && (
                <button type="button" onClick={onOpenCompareLab} className="text-xs font-medium text-amber-accent hover:underline whitespace-nowrap">
                  Open Compare Lab
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {winnerSwitches.map(({ sw, wins }) => (
                <div key={sw.id} className="flex items-center gap-2 pl-2 pr-1.5 py-1.5 rounded-lg border border-amber-mid/70 bg-surface shrink-0 max-w-[280px]">
                  <button type="button" onClick={() => onJumpToSwitch(sw)} className="flex items-center gap-2 min-w-0 text-left hover:opacity-90">
                    <SwitchGlyph sw={sw} size={26} detailed={false} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate max-w-[140px]">{sw.name}</div>
                      <div className="text-[10px] font-mono text-amber-tint truncate">
                        {wins > 1 ? `${wins}× Winner` : 'Shootout Winner'}
                      </div>
                    </div>
                  </button>
                  <button type="button" onClick={() => onAudition(sw)} aria-label={`Play ${sw.name}`} className="p-1.5 rounded border border-amber-mid bg-amber-soft text-amber-tint hover:bg-cta hover:text-cta-ink shrink-0">
                    <Play className="w-3 h-3" fill="currentColor" />
                  </button>
                  <button type="button" onClick={() => onRemoveWinner(sw.id)} aria-label={`Remove ${sw.name} from bracket winners`} title="Remove from bracket winners" className="p-1.5 rounded border border-line text-subtle hover:text-rose-400 shrink-0">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
