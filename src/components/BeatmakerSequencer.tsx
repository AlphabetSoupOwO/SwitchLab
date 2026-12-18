import { useState } from 'react';
import { Copy, Minus, Play, Plus, Square, Trash2 } from 'lucide-react';
import {
  MAX_BEATMAKER_STEPS, MIN_BEATMAKER_STEPS, STARTER_GROOVES, type BeatmakerPadConfig,
} from '../data/beatmakerKits';
import { BeatmakerBarNav } from './BeatmakerBarNav';

interface BeatmakerSequencerProps {
  visiblePads: BeatmakerPadConfig[];
  pattern: number[][];
  stepCount: number;
  grooveId: string;
  bpm: number;
  playingSeq: boolean;
  currentStep: number;
  onTogglePlay: () => void;
  onSelectGroove: (grooveId: string) => void;
  onResizeSteps: (nextSteps: number) => void;
  onDuplicateBar: (sourceBar: number) => void;
  onClear: () => void;
  onChangeBpm: (bpm: number) => void;
  onToggleStep: (rowIdx: number, stepIdx: number) => void;
}

export function BeatmakerSequencer({
  visiblePads, pattern, stepCount, grooveId, bpm, playingSeq, currentStep,
  onTogglePlay, onSelectGroove, onResizeSteps, onDuplicateBar, onClear, onChangeBpm, onToggleStep,
}: BeatmakerSequencerProps) {
  const barCount = Math.max(1, Math.ceil(stepCount / 16));
  const [selectedBar, setSelectedBar] = useState(0);
  const [viewAllBars, setViewAllBars] = useState(false);
  const [followPlayhead, setFollowPlayhead] = useState(true);

  const safeSelectedBar = Math.min(selectedBar, barCount - 1);
  const playingBar = currentStep >= 0 ? Math.floor(currentStep / 16) : -1;
  const activeBar = !viewAllBars && followPlayhead && playingSeq && playingBar >= 0 ? playingBar : safeSelectedBar;
  const startStep = viewAllBars ? 0 : activeBar * 16;
  const displaySteps = viewAllBars ? stepCount : Math.min(16, stepCount - startStep);

  return (
    <div className="p-3.5 rounded-xl bg-canvas border border-line space-y-3 min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-col @5xl/workspace:flex-row @5xl/workspace:items-center justify-between gap-2.5 min-w-0 max-w-full">
        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`px-3 h-9 sm:h-8 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-opacity ${
              playingSeq
                ? 'bg-cta text-cta-ink hover:opacity-90 shadow-xs'
                : 'border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90'
            }`}
          >
            {playingSeq ? <Square className="w-3 h-3 shrink-0" fill="currentColor" /> : <Play className="w-3 h-3 shrink-0" fill="currentColor" />}
            {playingSeq ? 'Stop Groove' : `Play ${stepCount}-Step`}
          </button>

          <select
            aria-label="Load starter beat pattern"
            value={grooveId}
            onChange={(e) => { setSelectedBar(0); onSelectGroove(e.target.value); }}
            className="w-full sm:w-auto max-w-full min-w-0 px-2.5 h-9 sm:h-8 text-base sm:text-xs rounded-lg border border-line bg-surface text-ink truncate"
          >
            {STARTER_GROOVES.map((g) => (
              <option key={g.id} value={g.id}>{g.name} · {g.genre} ({g.bpm} BPM)</option>
            ))}
          </select>

          <div className="flex items-center gap-2 px-2.5 h-9 sm:h-8 rounded-lg border border-line bg-surface text-xs font-mono tabular-nums flex-1 sm:flex-none min-w-0 max-w-full">
            <span className="text-muted text-[10px] shrink-0">BPM</span>
            <input type="range" min={60} max={185} value={bpm} onChange={(e) => onChangeBpm(Number(e.target.value))} className="studio-slider flex-1 sm:flex-none sm:w-24 min-w-0" />
            <span className="text-ink w-8 shrink-0 text-right font-semibold">{bpm}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
          <div className="flex items-center rounded-lg border border-line bg-surface p-0.5 h-9 sm:h-8 text-xs font-mono min-w-0 max-w-full">
            <button
              type="button"
              disabled={stepCount <= MIN_BEATMAKER_STEPS}
              onClick={() => onResizeSteps(stepCount - 16)}
              title="Remove last 16 steps"
              aria-label="Shorten timeline by 16 steps"
              className="px-1.5 h-full rounded text-muted hover:text-ink disabled:opacity-35 shrink-0 flex items-center"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] tabular-nums text-ink whitespace-nowrap">
              {stepCount} Steps · {barCount} {barCount === 1 ? 'Bar' : 'Bars'}
            </span>
            <button
              type="button"
              disabled={stepCount >= MAX_BEATMAKER_STEPS}
              onClick={() => {
                const next = Math.min(MAX_BEATMAKER_STEPS, stepCount + 16);
                onResizeSteps(next);
                setSelectedBar(Math.ceil(next / 16) - 1);
              }}
              title="Extend timeline by 16 steps"
              aria-label="Extend timeline by 16 steps"
              className="px-1.5 h-full rounded text-amber-accent hover:bg-amber-soft disabled:opacity-35 shrink-0 flex items-center"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={stepCount >= MAX_BEATMAKER_STEPS && activeBar >= barCount - 1}
            onClick={() => {
              onDuplicateBar(activeBar);
              if (activeBar + 1 < Math.ceil(Math.min(MAX_BEATMAKER_STEPS, Math.max(stepCount, (activeBar + 2) * 16)) / 16)) {
                setSelectedBar(activeBar + 1);
              }
            }}
            title="Duplicate this bar into the next bar (extends timeline if needed)"
            className="px-2.5 h-9 sm:h-8 text-xs rounded-lg border border-line bg-surface text-ink-2 hover:border-amber-mid flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
          >
            <Copy className="w-3 h-3 text-amber-accent shrink-0" /> Dup Bar
          </button>

          <button
            type="button"
            onClick={onClear}
            className="px-2.5 h-9 sm:h-8 text-xs rounded-lg border border-line bg-surface text-muted hover:text-ink flex items-center gap-1 whitespace-nowrap"
          >
            <Trash2 className="w-3 h-3 shrink-0" /> Clear
          </button>
        </div>
      </div>

      <BeatmakerBarNav
        barCount={barCount} stepCount={stepCount} activeBar={activeBar} playingBar={playingBar}
        playingSeq={playingSeq} viewAllBars={viewAllBars} followPlayhead={followPlayhead}
        onSelectBar={(b) => { setViewAllBars(false); setSelectedBar(b); }}
        onToggleViewAll={() => setViewAllBars((v) => !v)}
        onToggleFollow={() => setFollowPlayhead((f) => !f)}
      />

      <div className="flex items-center justify-between text-[10px] font-mono text-subtle sm:hidden">
        <span>Tap pads or steps below</span>
        <span>Swipe grid →</span>
      </div>

      <div className="w-full max-w-full overflow-x-auto studio-scroll pb-1">
        <div style={{ minWidth: viewAllBars ? `${Math.max(520, stepCount * 28)}px` : '420px' }} className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-16 sm:w-28 shrink-0 text-[10px] font-mono text-subtle uppercase tracking-wide">{viewAllBars ? `Steps 1–${stepCount}` : `Bar ${activeBar + 1}`}</span>
            <div className="grid gap-1 flex-1" style={{ gridTemplateColumns: `repeat(${displaySteps}, minmax(0, 1fr))` }}>
              {Array.from({ length: displaySteps }, (_, i) => {
                const absStep = startStep + i;
                return (
                  <span key={absStep} className={`text-center font-mono text-[10px] tabular-nums ${absStep % 16 === 0 ? 'text-amber-accent font-bold' : absStep % 4 === 0 ? 'text-ink-3 font-semibold' : 'text-subtle/60'}`}>
                    {absStep % 4 === 0 ? `${Math.floor((absStep % 16) / 4) + 1}` : '·'}
                  </span>
                );
              })}
            </div>
          </div>

          {visiblePads.map((pad, rowIdx) => (
            <div key={pad.slot} className="flex items-center gap-2">
              <div className="w-16 sm:w-28 flex items-center gap-1.5 shrink-0 min-w-0">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: pad.accentHex }} />
                <span className="text-[11px] font-mono text-ink-3 truncate">[{pad.slot}] {pad.drumRole.split(' ')[0]}</span>
              </div>
              <div className="grid gap-1 flex-1" style={{ gridTemplateColumns: `repeat(${displaySteps}, minmax(0, 1fr))` }}>
                {Array.from({ length: displaySteps }, (_, i) => {
                  const absStep = startStep + i;
                  const active = Boolean(pattern[rowIdx]?.[absStep]);
                  const isHead = currentStep === absStep;
                  const isBarStart = absStep > startStep && absStep % 16 === 0;
                  const isQuarterDownbeat = absStep % 4 === 0;
                  return (
                    <button
                      key={absStep}
                      type="button"
                      aria-label={`Pad ${pad.slot} step ${absStep + 1}`}
                      onClick={() => onToggleStep(rowIdx, absStep)}
                      className={`h-8 rounded border transition-colors touch-manipulation ${
                        isBarStart ? 'ml-1.5' : isQuarterDownbeat && i > 0 ? 'ml-0.5' : ''
                      } ${
                        active
                          ? 'border-amber-accent bg-amber-accent/80'
                          : isHead
                            ? 'border-amber-mid bg-amber-soft'
                            : isQuarterDownbeat
                              ? 'border-line-strong bg-surface hover:border-amber-mid'
                              : 'border-line bg-surface/65 hover:border-line-strong'
                      } ${isHead && active ? 'ring-2 ring-amber-accent' : ''}`}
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
