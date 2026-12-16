import { Disc3, HelpCircle, Keyboard, Play, RotateCcw, Square } from 'lucide-react';
import { PROMPT_CATEGORIES, type PromptCategory } from '../data/typingDeck';
import type { ModRackState, SwitchProfile } from '../types/switch';

export type PlaygroundSubMode = 'typing' | 'beatmaker' | 'switchle';

interface PlaygroundHeaderProps {
  mode: PlaygroundSubMode;
  onSelectMode: (mode: PlaygroundSubMode) => void;
  activeSwitch: SwitchProfile;
  mods: ModRackState;
  wpm: number;
  accuracy: number;
  keystrokes: number;
  autoTyping: boolean;
  autoTypeWpm: number;
  category: PromptCategory;
  onToggleAutoType: () => void;
  onChangeAutoTypeWpm: (wpm: number) => void;
  onReset: () => void;
  onSelectCategory: (cat: PromptCategory) => void;
}

const MODE_TABS: Array<{ id: PlaygroundSubMode; label: string; extra?: string; icon: typeof Keyboard }> = [
  { id: 'typing', label: 'Typing Deck', icon: Keyboard },
  { id: 'beatmaker', label: 'Beatmaker', extra: '(1–6)', icon: Disc3 },
  { id: 'switchle', label: 'Switchle', extra: 'Daily', icon: HelpCircle },
];

export function PlaygroundHeader({
  mode, onSelectMode, activeSwitch, mods, wpm, accuracy, keystrokes,
  autoTyping, autoTypeWpm, category, onToggleAutoType, onChangeAutoTypeWpm, onReset, onSelectCategory,
}: PlaygroundHeaderProps) {
  return (
    <div className="space-y-3 min-w-0 max-w-full">
      <div className="flex flex-col @3xl/workspace:flex-row @3xl/workspace:items-center justify-between gap-3 pb-3.5 border-b border-line min-w-0">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div className="p-2 rounded-md bg-canvas border border-line shrink-0 mt-0.5 sm:mt-0">
            <Keyboard className="w-4 h-4 text-amber-accent" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-ink leading-tight">Live Acoustic Typing Playground</h2>
            <p className="text-xs text-muted mt-0.5 break-words">
              {mode === 'typing' && (
                <>
                  Typing <span className="text-ink-2 font-medium">{activeSwitch.name}</span> with{' '}
                  {mods.bypassed ? 'raw unmodded sound' : `${mods.mountStyle} mount, ${mods.plateMaterial} plate & ${mods.stabTuning} stabs`}.
                </>
              )}
              {mode === 'beatmaker' && 'Map 4–6 contrasting switch builds to keys 1–6 and finger-drum polyphonic beats.'}
              {mode === 'switchle' && 'Daily audio-first switch mystery challenge with progressive clues and spoiler-free sharing.'}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Playground modes"
          className="grid grid-cols-3 items-stretch gap-1 p-1 rounded-lg bg-canvas border border-line w-full @3xl/workspace:w-auto @3xl/workspace:shrink-0 min-w-0"
        >
          {MODE_TABS.map((t) => {
            const Icon = t.icon;
            const active = mode === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onSelectMode(t.id)}
                className={`justify-center px-2 sm:px-3.5 py-2 @3xl/workspace:py-1.5 min-h-[36px] text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] shadow-2xs'
                    : 'text-muted hover:text-ink hover:bg-surface/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {t.label}
                  {t.extra && <span className="hidden min-[440px]:inline"> {t.extra}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {mode === 'typing' && (
        <div className="flex flex-col @5xl/workspace:flex-row @5xl/workspace:items-center justify-between gap-2.5 p-2.5 rounded-md bg-canvas border border-line min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {PROMPT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-2.5 py-1.5 min-h-[34px] sm:min-h-[32px] text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                  category === cat.id
                    ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-amber-tint font-semibold'
                    : 'border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2 pt-2 @5xl/workspace:pt-0 border-t @5xl/workspace:border-t-0 border-line-soft font-mono text-xs tabular-nums min-w-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-subtle text-[10px]">SPEED</span>
                <span className="text-sm font-semibold text-amber-accent">{wpm} WPM</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-subtle text-[10px]">ACC</span>
                <span className="text-sm font-semibold text-cyan-accent">{accuracy}%</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-subtle text-[10px]">KEYS</span>
                <span className="text-sm font-semibold text-ink">{keystrokes}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <div className="flex items-center gap-2 px-2.5 h-9 sm:h-8 rounded border border-line bg-surface min-w-0">
                <label htmlFor="auto-type-wpm" className="text-[10px] text-muted whitespace-nowrap">PACE</label>
                <input
                  id="auto-type-wpm"
                  type="range"
                  min={30}
                  max={200}
                  step={5}
                  value={autoTypeWpm}
                  onChange={(e) => onChangeAutoTypeWpm(Number(e.target.value))}
                  aria-label="Auto-Type WPM speed"
                  className="studio-slider w-16 sm:w-20 min-w-0"
                />
                <span className="text-[11px] font-semibold text-ink whitespace-nowrap w-14 text-right">{autoTypeWpm} WPM</span>
              </div>
              <button
                type="button"
                onClick={onToggleAutoType}
                className={`px-3 h-9 sm:h-8 text-xs font-semibold rounded border flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  autoTyping ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint' : 'border-[#F59E0B]/60 bg-[#F59E0B]/12 text-amber-tint hover:bg-[#F59E0B]/20'
                }`}
              >
                {autoTyping ? <Square className="w-3 h-3 shrink-0" fill="currentColor" /> : <Play className="w-3 h-3 shrink-0" fill="currentColor" />}
                {autoTyping ? 'Stop Auto' : 'Auto-Type'}
              </button>
              <button
                type="button"
                onClick={onReset}
                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center rounded border border-line-strong bg-surface text-muted hover:text-ink shrink-0"
                title="Reset typing prompt"
                aria-label="Reset typing prompt"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
