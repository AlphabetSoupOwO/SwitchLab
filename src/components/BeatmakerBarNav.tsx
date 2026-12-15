interface BeatmakerBarNavProps {
  barCount: number;
  stepCount: number;
  activeBar: number;
  playingBar: number;
  playingSeq: boolean;
  viewAllBars: boolean;
  followPlayhead: boolean;
  onSelectBar: (barIdx: number) => void;
  onToggleViewAll: () => void;
  onToggleFollow: () => void;
}

export function BeatmakerBarNav({
  barCount, stepCount, activeBar, playingBar, playingSeq, viewAllBars, followPlayhead,
  onSelectBar, onToggleViewAll, onToggleFollow,
}: BeatmakerBarNavProps) {
  if (barCount <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-line-soft min-w-0">
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {Array.from({ length: barCount }, (_, bIdx) => {
          const isSelected = !viewAllBars && activeBar === bIdx;
          const isPlayingHere = playingSeq && playingBar === bIdx;
          return (
            <button
              key={bIdx}
              type="button"
              onClick={() => onSelectBar(bIdx)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                isSelected
                  ? 'border-[#B45309] dark:border-[#F59E0B] bg-amber-soft text-amber-tint font-semibold'
                  : 'border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              <span>Bar {bIdx + 1}</span>
              {isPlayingHere && <span className="w-1.5 h-1.5 rounded-full bg-[#06B6D4]" />}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onToggleViewAll}
          className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap ${
            viewAllBars
              ? 'border-[#0E7490] dark:border-[#06B6D4] bg-cyan-soft text-cyan-tint font-semibold'
              : 'border-line bg-surface text-muted hover:text-ink'
          }`}
        >
          All ({stepCount})
        </button>
      </div>
      {!viewAllBars && (
        <button
          type="button"
          onClick={onToggleFollow}
          className={`px-2 py-1 text-[11px] font-mono rounded border whitespace-nowrap ${
            followPlayhead ? 'border-[#06B6D4]/50 bg-cyan-soft text-cyan-tint' : 'border-line bg-surface text-muted'
          }`}
        >
          Auto-Follow: {followPlayhead ? 'ON' : 'OFF'}
        </button>
      )}
    </div>
  );
}
