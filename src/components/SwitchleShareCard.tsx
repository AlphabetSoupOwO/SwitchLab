import { useState } from 'react';
import { Check, Copy, Sparkles } from 'lucide-react';
import type { SwitchProfile } from '../types/switch';
import { buildSwitchleShareText, type SwitchleGuess, type SwitchleStats } from '../utils/switchleEngine';

interface SwitchleShareCardProps {
  puzzleNum: number;
  target: SwitchProfile;
  guesses: SwitchleGuess[];
  won: boolean;
  hintsUsed: number;
  isPractice: boolean;
  stats: SwitchleStats;
  onAuditionTarget: () => void;
  onStartPractice: () => void;
}

export function SwitchleShareCard({
  puzzleNum, target, guesses, won, hintsUsed, isPractice, stats, onAuditionTarget, onStartPractice,
}: SwitchleShareCardProps) {
  const [copiedFmt, setCopiedFmt] = useState<'discord' | 'reddit' | null>(null);
  const discordText = buildSwitchleShareText(puzzleNum, guesses, won, hintsUsed, stats.currentStreak, 'discord');

  const copyShare = async (fmt: 'discord' | 'reddit') => {
    const text = buildSwitchleShareText(puzzleNum, guesses, won, hintsUsed, stats.currentStreak, fmt);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFmt(fmt);
      window.setTimeout(() => setCopiedFmt(null), 2200);
    } catch { /* ignore clipboard errors */ }
  };

  return (
    <div className="p-4 rounded-xl border border-amber-mid bg-surface-active studio-card space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-line">
        <div>
          <div className="text-xs font-mono text-amber-accent">
            {isPractice ? 'Practice Round Complete' : `Switchle #${puzzleNum} Complete`}
          </div>
          <h4 className="text-base font-bold text-ink">
            {won ? `Solved in ${guesses.length}/6: ${target.name}` : `Answer: ${target.name}`}
          </h4>
          <p className="text-xs text-muted">
            {target.brand} · <span className="capitalize">{target.type}</span> · {target.bottomOutForce}gf · {target.acousticSignature.fundamentalHz}Hz · {target.stemMaterial} stem
          </p>
        </div>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums shrink-0">
          <div><span className="text-[10px] text-subtle block">STREAK</span><span className="text-base font-bold text-amber-accent">{stats.currentStreak}</span></div>
          <div><span className="text-[10px] text-subtle block">BEST</span><span className="text-base font-bold text-amber-tint">{stats.maxStreak}</span></div>
          <div><span className="text-[10px] text-subtle block">WIN %</span><span className="text-base font-bold text-ink">{stats.played ? Math.round((stats.won / stats.played) * 100) : 0}%</span></div>
        </div>
      </div>

      <pre className="p-3 rounded-lg border border-line bg-canvas font-mono text-[11px] leading-relaxed text-ink-2 overflow-x-auto whitespace-pre">
        {discordText}
      </pre>

      <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
        <button
          type="button"
          onClick={() => copyShare('discord')}
          className="px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap shadow-xs"
        >
          {copiedFmt === 'discord' ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
          {copiedFmt === 'discord' ? 'Copied Discord Card!' : 'Copy for Discord'}
        </button>
        <button
          type="button"
          onClick={() => copyShare('reddit')}
          className="px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-mid flex items-center gap-1.5 whitespace-nowrap"
        >
          {copiedFmt === 'reddit' ? <Check className="w-3.5 h-3.5 text-amber-accent shrink-0" /> : <Copy className="w-3.5 h-3.5 text-amber-accent shrink-0" />}
          {copiedFmt === 'reddit' ? 'Copied Reddit Table!' : 'Copy for Reddit'}
        </button>
        <button
          type="button"
          onClick={onAuditionTarget}
          className="px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-mid whitespace-nowrap"
        >
          Load Switch in Typing Deck
        </button>
        <button
          type="button"
          onClick={onStartPractice}
          className="px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1.5 sm:ml-auto whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" /> Play Practice Round
        </button>
      </div>
    </div>
  );
}
