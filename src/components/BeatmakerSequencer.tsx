import { Play, Square, Trash2 } from 'lucide-react';
import { STARTER_GROOVES, type BeatmakerPadConfig } from '../data/beatmakerKits';

interface BeatmakerSequencerProps {
  visiblePads: BeatmakerPadConfig[];
  pattern: number[][];
  bpm: number;
  playingSeq: boolean;
  currentStep: number;
  onTogglePlay: () => void;
  onSelectGroove: (grooveId: string) => void;
  onClear: () => void;
  onChangeBpm: (bpm: number) => void;
  onToggleStep: (rowIdx: number, stepIdx: number) => void;
}

export function BeatmakerSequencer({
  visiblePads, pattern, bpm, playingSeq, currentStep,
  onTogglePlay, onSelectGroove, onClear, onChangeBpm, onToggleStep,
}: BeatmakerSequencerProps) {
  return (
    <div className="p-3 rounded-md bg-canvas border border-line space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded border flex items-center gap-1.5 ${
              playingSeq ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint' : 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-amber-tint'
            }`}
          >
            {playingSeq ? <Square className="w-3 h-3" fill="currentColor" /> : <Play className="w-3 h-3" fill="currentColor" />}
            {playingSeq ? 'Stop Groove' : 'Play 16-Step Groove'}
          </button>
          <select
            aria-label="Load starter beat pattern"
            onChange={(e) => onSelectGroove(e.target.value)}
            className="px-2 py-1.5 text-base sm:text-xs rounded border border-line bg-surface text-ink"
          >
            {STARTER_GROOVES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.bpm} BPM)
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onClear}
            className="px-2.5 py-1.5 text-xs rounded border border-line bg-surface text-muted hover:text-ink flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> Clear
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
          <span className="text-muted">BPM</span>
          <input type="range" min={75} max={155} value={bpm} onChange={(e) => onChangeBpm(Number(e.target.value))} className="studio-slider w-24" />
          <span className="text-ink w-8">{bpm}</span>
        </div>
      </div>

      <div className="overflow-x-auto no-scrollbar">
        <div className="min-w-[540px] space-y-1.5">
          {visiblePads.map((pad, rowIdx) => (
            <div key={pad.slot} className="flex items-center gap-1.5">
              <span className="w-24 text-[11px] font-mono text-muted truncate shrink-0">
                [{pad.slot}] {pad.drumRole.split(' ')[0]}
              </span>
              <div className="grid grid-cols-16 gap-1 flex-1">
                {Array.from({ length: 16 }, (_, stepIdx) => {
                  const active = Boolean(pattern[rowIdx]?.[stepIdx]);
                  const isHead = currentStep === stepIdx;
                  return (
                    <button
                      key={stepIdx}
                      type="button"
                      aria-label={`Pad ${pad.slot} step ${stepIdx + 1}`}
                      onClick={() => onToggleStep(rowIdx, stepIdx)}
                      className={`h-6 rounded border transition-colors ${stepIdx % 4 === 0 ? 'ml-0.5' : ''} ${
                        active
                          ? 'border-[#F59E0B] bg-[#F59E0B]/80'
                          : isHead
                            ? 'border-[#06B6D4] bg-[#06B6D4]/20'
                            : 'border-line bg-surface hover:border-line-strong'
                      } ${isHead && active ? 'ring-2 ring-[#06B6D4]' : ''}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
