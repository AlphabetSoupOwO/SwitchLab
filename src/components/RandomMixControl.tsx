import { useState } from 'react';
import { Dices } from 'lucide-react';

export type RandomMixCount = 'any' | 2 | 3 | 4 | 5 | 6;

interface RandomMixControlProps {
  onRandomize: (count: number) => void;
  label?: string;
}

export function RandomMixControl({ onRandomize, label = 'Random Mix' }: RandomMixControlProps) {
  const [choice, setChoice] = useState<RandomMixCount>('any');

  const triggerMix = () => {
    const count = choice === 'any' ? 2 + Math.floor(Math.random() * 5) : choice;
    onRandomize(count);
  };

  return (
    <div className="flex items-stretch rounded-md border border-[#0891B2]/50 dark:border-[#06B6D4]/55 bg-cyan-soft overflow-hidden min-h-[38px] sm:min-h-0 min-w-0 max-w-full shrink-0">
      <select
        aria-label="Random switch count"
        value={String(choice)}
        onChange={(e) => {
          const v = e.target.value;
          setChoice(v === 'any' ? 'any' : (Number(v) as 2 | 3 | 4 | 5 | 6));
        }}
        className="px-2 py-1.5 text-base sm:text-xs font-mono bg-transparent text-cyan-tint focus:outline-none cursor-pointer shrink-0"
      >
        <option value="any" className="bg-surface text-ink">2–6</option>
        <option value="2" className="bg-surface text-ink">2</option>
        <option value="3" className="bg-surface text-ink">3</option>
        <option value="4" className="bg-surface text-ink">4</option>
        <option value="5" className="bg-surface text-ink">5</option>
        <option value="6" className="bg-surface text-ink">6</option>
      </select>
      <button
        type="button"
        onClick={triggerMix}
        className="px-2.5 py-2 sm:py-1.5 text-xs font-semibold border-l border-[#0891B2]/35 dark:border-[#06B6D4]/40 bg-cyan-soft hover:opacity-85 text-cyan-tint flex items-center justify-center gap-1.5 whitespace-nowrap transition-opacity flex-1 min-w-0"
      >
        <Dices className="w-3.5 h-3.5 text-cyan-accent shrink-0" />
        <span>{label}</span>
      </button>
    </div>
  );
}
