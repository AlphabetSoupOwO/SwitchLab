import type { RefObject } from 'react';
import { ChevronRight } from 'lucide-react';
import type { TypingPassage } from '../data/typingDeck';

interface TypingPromptBoxProps {
  passage: TypingPassage;
  passageIndex: number;
  passageCount: number;
  typedText: string;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onChangeText: (value: string) => void;
  onNextPassage: () => void;
  onPhysicalKeyDown: (code: string) => void;
  onPhysicalKeyUp: (code: string) => void;
}

export function TypingPromptBox({
  passage,
  passageIndex,
  passageCount,
  typedText,
  inputRef,
  onChangeText,
  onNextPassage,
  onPhysicalKeyDown,
  onPhysicalKeyUp,
}: TypingPromptBoxProps) {
  const promptText = passage.text;
  const pct = Math.min(100, Math.round((typedText.length / Math.max(1, promptText.length)) * 100));

  return (
    <div onClick={() => inputRef.current?.focus()} className="relative p-4 sm:p-5 rounded-md bg-canvas border border-line cursor-text space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line-soft text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted min-w-0">
          <span className="font-semibold text-ink">{passage.title}</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize text-cyan-accent font-medium shrink-0">{passage.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums shrink-0">
            Passage {passageIndex + 1}/{passageCount}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
          <span className="font-mono text-[11px] tabular-nums text-muted">
            {typedText.length}/{promptText.length} chars ({pct}%)
          </span>
          <button
            type="button"
            onClick={onNextPassage}
            className="px-2.5 h-7 text-[11px] font-medium rounded border border-line-strong bg-surface text-ink-3 hover:border-[#F59E0B] hover:text-amber-tint flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            Next Passage
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="h-1 w-full rounded-full bg-surface overflow-hidden">
        <div className="h-full bg-[#B45309] dark:bg-[#F59E0B] transition-all duration-150" style={{ width: `${pct}%` }} />
      </div>

      <p className="font-mono text-sm sm:text-[15px] leading-relaxed sm:leading-7 select-none max-h-36 overflow-y-auto pr-1">
        {promptText.split('').map((char, idx) => {
          const cls =
            idx < typedText.length
              ? typedText[idx] === char
                ? 'text-ink font-medium'
                : 'text-rose-600 dark:text-rose-400 bg-rose-500/15'
              : idx === typedText.length
                ? 'text-amber-accent underline decoration-[#F59E0B] decoration-2 underline-offset-4'
                : 'text-subtle';
          return (
            <span key={idx} className={cls}>
              {char}
            </span>
          );
        })}
      </p>

      <textarea
        ref={inputRef}
        value={typedText}
        onChange={(e) => onChangeText(e.target.value)}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
          onPhysicalKeyDown(e.code || e.key);
        }}
        onKeyUp={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          onPhysicalKeyUp(e.code || e.key);
        }}
        rows={2}
        placeholder="Tap here to type on mobile, or type on your physical keyboard..."
        className="w-full px-3 py-2 text-base sm:text-xs font-mono bg-surface border border-line rounded text-ink placeholder:text-subtle focus:outline-none focus:border-[#F59E0B] resize-none"
      />
    </div>
  );
}
