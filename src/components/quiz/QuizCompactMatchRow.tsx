import { AudioLines, Layers, RefreshCw, Sparkles, Tag, Volume2 } from 'lucide-react';
import type { QuizMatch, SwitchProfile } from '../../types/switch';
import { SwitchGlyph } from '../SwitchGlyph';

interface QuizCompactMatchRowProps {
  kind: 'value' | 'wacky';
  title: string;
  subtitle: string;
  matches: QuizMatch[];
  onAudition: (sw: SwitchProfile) => void;
  onTypingBurst?: (sw: SwitchProfile) => void;
  onSelectSwitch: (sw: SwitchProfile) => void;
  onReroll?: () => void;
}

export function QuizCompactMatchRow({
  kind,
  title,
  subtitle,
  matches,
  onAudition,
  onTypingBurst,
  onSelectSwitch,
  onReroll,
}: QuizCompactMatchRowProps) {
  if (matches.length === 0) return null;
  const isValue = kind === 'value';
  const Icon = isValue ? Tag : Sparkles;

  const iconTone = isValue
    ? 'text-teal-700/80 dark:text-teal-300/75'
    : 'text-indigo-700/80 dark:text-indigo-300/75';
  const cardBorder = isValue
    ? 'border-teal-700/20 dark:border-teal-400/20 hover:border-teal-700/40 dark:hover:border-teal-400/38'
    : 'border-indigo-700/20 dark:border-indigo-400/20 hover:border-indigo-700/40 dark:hover:border-indigo-400/38';
  const kickerTone = isValue
    ? 'text-teal-700/85 dark:text-teal-300/75'
    : 'text-indigo-700/85 dark:text-indigo-300/75';
  const glyphBorder = isValue
    ? 'border-teal-700/20 dark:border-teal-400/20'
    : 'border-indigo-700/20 dark:border-indigo-400/20';

  return (
    <section className="pt-4 border-t border-line-soft space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${iconTone}`} aria-hidden="true" />
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-semibold text-ink">{title}</h4>
            <p className="text-[11px] text-muted leading-snug">{subtitle}</p>
          </div>
        </div>
        {onReroll && (
          <button
            type="button"
            onClick={onReroll}
            className="self-start sm:self-auto h-8 px-2.5 text-[11px] font-medium rounded-lg border border-indigo-700/25 dark:border-indigo-400/25 bg-canvas text-ink-2 hover:text-ink hover:border-indigo-700/45 dark:hover:border-indigo-400/45 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 shrink-0 ${iconTone}`} /> Reroll Twists
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-3 gap-3 items-stretch">
        {matches.map((match) => {
          const sw = match.switchProfile;
          return (
            <article
              key={sw.id}
              className={`h-full p-3 rounded-xl border bg-canvas flex flex-col justify-between gap-2.5 transition-[transform,border-color] duration-150 ease-out hover:-translate-y-0.5 ${cardBorder}`}
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className={`p-1 rounded-lg bg-surface border shrink-0 ${glyphBorder}`}>
                    <SwitchGlyph sw={sw} size={30} detailed={false} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    {match.badge && (
                      <div className={`font-mono text-[10px] font-medium leading-tight truncate ${kickerTone}`}>
                        {match.badge}
                      </div>
                    )}
                    <h5 className="text-xs font-semibold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>
                      {sw.name}
                    </h5>
                    <div className="text-[10px] font-mono text-subtle tabular-nums">
                      {sw.brand} · <span className="capitalize">{sw.type}</span> · {sw.bottomOutForce}gf
                    </div>
                  </div>
                </div>

                <ul className="space-y-0.5 text-[11px] text-muted leading-snug">
                  {match.reasons.slice(0, 2).map((reason, idx) => (
                    <li key={idx} className="line-clamp-2">
                      · {reason}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-line-soft flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onAudition(sw)}
                  className="h-8 px-2 text-[11px] font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <Volume2 className="w-3 h-3 shrink-0" /> Key
                </button>
                {onTypingBurst && (
                  <button
                    type="button"
                    onClick={() => onTypingBurst(sw)}
                    className="h-8 px-2 text-[11px] font-medium rounded-lg border border-line bg-surface text-ink-2 hover:text-ink hover:border-line-strong flex items-center gap-1 whitespace-nowrap transition-colors"
                  >
                    <AudioLines className="w-3 h-3 shrink-0" /> Burst
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectSwitch(sw)}
                  className="flex-1 h-8 px-2 text-[11px] font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-mid flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
                >
                  <Layers className="w-3 h-3 shrink-0" /> Tune
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
