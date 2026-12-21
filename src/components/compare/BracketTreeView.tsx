import { useState } from 'react';
import { ChevronDown, ChevronUp, Crown } from 'lucide-react';
import type { BracketContender, BracketMatch, BracketSize } from '../../types/bracket';
import type { SwitchProfile } from '../../types/switch';
import { getBracketRoundCount, getBracketRoundLabel } from '../../utils/bracketEngine';

interface BracketTreeViewProps {
  size: BracketSize;
  matches: BracketMatch[];
  contenders: BracketContender[];
  switchMap: Map<string, SwitchProfile>;
  activeMatchId: string | null;
  blindMode: boolean;
  defaultExpanded?: boolean;
}

export function BracketTreeView({
  size, matches, contenders, switchMap, activeMatchId, blindMode, defaultExpanded = false,
}: BracketTreeViewProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const totalRounds = getBracketRoundCount(size);
  const contenderMap = new Map(contenders.map((c) => [c.entryId, c]));

  const labelFor = (entryId: string | null, match: BracketMatch): string => {
    if (!entryId) return 'TBD';
    const c = contenderMap.get(entryId);
    if (!c) return 'TBD';
    if (blindMode && !match.revealed && !match.winnerId) {
      return `Mystery #${c.seed}`;
    }
    return switchMap.get(c.switchId)?.name || `Seed #${c.seed}`;
  };

  const finalMatch = matches[matches.length - 1];
  const championName = finalMatch?.winnerId
    ? switchMap.get(contenderMap.get(finalMatch.winnerId)?.switchId || '')?.name || 'Champion'
    : 'TBD';

  const treeContent = (
    <div className="overflow-x-auto pb-1">
      <div className="flex items-stretch gap-5 min-w-max">
        {Array.from({ length: totalRounds }, (_, r) => {
          const roundMatches = matches.filter((m) => m.roundIndex === r);
          return (
            <div key={r} className="w-52 shrink-0 flex flex-col gap-2">
              <div className="text-[11px] font-semibold text-muted px-1">
                {getBracketRoundLabel(size, r)}
              </div>
              <div className="flex-1 flex flex-col justify-around gap-3">
                {roundMatches.map((m) => {
                  const isActive = m.id === activeMatchId;
                  const winA = m.winnerId && m.winnerId === m.slotA;
                  const winB = m.winnerId && m.winnerId === m.slotB;
                  return (
                    <div key={m.id} className="relative flex items-center">
                      <div
                        className={`w-full rounded-lg border overflow-hidden text-xs ${
                          isActive ? 'border-amber-accent bg-amber-soft/30' : 'border-line bg-canvas'
                        }`}
                      >
                        <div className={`px-2.5 py-1.5 flex items-center justify-between gap-1.5 border-b border-line-soft ${
                          winA ? 'bg-amber-soft/60 text-amber-tint font-semibold' : m.winnerId ? 'text-subtle' : 'text-ink-2'
                        }`}>
                          <span className="truncate">{labelFor(m.slotA, m)}</span>
                          {winA && <span className="text-[10px] font-mono shrink-0">W</span>}
                        </div>
                        <div className={`px-2.5 py-1.5 flex items-center justify-between gap-1.5 ${
                          winB ? 'bg-amber-soft/60 text-amber-tint font-semibold' : m.winnerId ? 'text-subtle' : 'text-ink-2'
                        }`}>
                          <span className="truncate">{labelFor(m.slotB, m)}</span>
                          {winB && <span className="text-[10px] font-mono shrink-0">W</span>}
                        </div>
                      </div>
                      <span aria-hidden="true" className="absolute -right-5 top-1/2 w-5 h-px bg-line-strong" />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="w-56 shrink-0 flex flex-col gap-2">
          <div className="text-[11px] font-semibold text-amber-accent px-1">Champion</div>
          <div className="flex-1 flex items-center">
            <div className={`w-full rounded-lg border p-3 flex items-center gap-2 ${
              finalMatch?.winnerId ? 'border-amber-mid bg-amber-soft text-amber-tint' : 'border-line bg-canvas text-muted'
            }`}>
              <Crown className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold leading-snug break-words">{championName}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section className="bg-surface border border-line rounded-xl p-3.5 sm:p-4 space-y-3 studio-card">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-xs sm:text-sm font-bold text-ink">Reverse-Tree Bracket ({size} Contenders)</h3>
          <p className="text-[11px] text-muted hidden sm:block">Scroll horizontally for larger brackets. Active matchup is highlighted.</p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="lg:hidden px-2.5 py-1.5 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          {expanded ? 'Hide Tree' : 'Show Tree'}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className={`${expanded ? 'block' : 'hidden lg:block'}`}>
        {treeContent}
      </div>
    </section>
  );
}
