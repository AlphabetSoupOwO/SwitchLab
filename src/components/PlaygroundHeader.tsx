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
  category: PromptCategory;
  onToggleAutoType: () => void;
  onReset: () => void;
  onSelectCategory: (cat: PromptCategory) => void;
}

const MODE_TABS: Array<{ id: PlaygroundSubMode; label: string; icon: typeof Keyboard }> = [
  { id: 'typing', label: 'Typing Deck', icon: Keyboard },
  { id: 'beatmaker', label: 'Beatmaker (1–6)', icon: Disc3 },
  { id: 'switchle', label: 'Switchle Daily', icon: HelpCircle },
];

export function PlaygroundHeader({
  mode, onSelectMode, activeSwitch, mods, wpm, accuracy, keystrokes,
  autoTyping, category, onToggleAutoType, onReset, onSelectCategory,
}: PlaygroundHeaderProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col @2xl/workspace:flex-row @2xl/workspace:items-center justify-between gap-3 pb-3 border-b border-line min-w-0">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <Keyboard className="w-5 h-5 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-ink">Live Acoustic Typing Playground</h2>
            <p className="text-xs text-muted">
              {mode === 'typing' && (
                <>
                  Compare up to 6 switches live while typing {activeSwitch.name} with{' '}
                  {mods.bypassed ? 'raw unmodded sound' : `${mods.mountStyle} mount, ${mods.plateMaterial} plate & ${mods.stabTuning} stabs`}.
                </>
              )}
              {mode === 'beatmaker' && 'Map 4–6 contrasting switch builds to keys 1–6 and finger-drum polyphonic beats.'}
              {mode === 'switchle' && 'Daily audio-first switch mystery challenge with progressive clues and spoiler-free sharing.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full @2xl/workspace:w-auto min-w-0 max-w-full">
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-md bg-canvas border border-line w-full sm:w-auto max-w-full">
            {MODE_TABS.map((t) => {
              const Icon = t.icon;
              const active = mode === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectMode(t.id)}
                  className={`flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    active ? 'bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10]' : 'text-muted hover:text-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {mode === 'typing' && (
        <div className="flex flex-col @2xl/workspace:flex-row @2xl/workspace:items-center justify-between gap-3 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
            {PROMPT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                  category === cat.id
                    ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-amber-tint'
                    : 'border-line bg-canvas text-muted hover:text-ink'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4 font-mono text-xs tabular-nums w-full @2xl/workspace:w-auto min-w-0 max-w-full">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div><span className="text-subtle block text-[10px]">SPEED</span><span className="text-sm sm:text-base font-semibold text-amber-accent">{wpm} WPM</span></div>
              <div><span className="text-subtle block text-[10px]">ACCURACY</span><span className="text-sm sm:text-base font-semibold text-cyan-accent">{accuracy}%</span></div>
              <div><span className="text-subtle block text-[10px]">KEYS</span><span className="text-sm sm:text-base font-semibold text-ink">{keystrokes}</span></div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleAutoType}
                className={`px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded border flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  autoTyping ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-cyan-tint' : 'border-[#F59E0B]/60 bg-[#F59E0B]/12 text-amber-tint hover:bg-[#F59E0B]/20'
                }`}
              >
                {autoTyping ? <Square className="w-3 h-3" fill="currentColor" /> : <Play className="w-3 h-3" fill="currentColor" />}
                {autoTyping ? 'Stop Auto' : 'Auto-Type'}
              </button>
              <button
                type="button"
                onClick={onReset}
                className="p-2 min-w-[38px] min-h-[38px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded border border-line-strong bg-canvas text-muted hover:text-ink"
                title="Reset typing prompt"
                aria-label="Reset typing prompt"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
