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

  return (
    <section className="pt-4 border-t border-line-soft space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <Icon className="w-4 h-4 shrink-0 mt-0.5 text-amber-accent" />
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-semibold text-ink">{title}</h4>
            <p className="text-[11px] text-muted leading-snug">{subtitle}</p>
          </div>
        </div>
        {onReroll && (
          <button
            type="button"
            onClick={onReroll}
            className="self-start sm:self-auto px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3 h-3" /> Reroll Twists
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 @lg/workspace:grid-cols-3 gap-3">
        {matches.map((match) => {
          const sw = match.switchProfile;
          return (
            <article
              key={sw.id}
              className="p-3 rounded-xl border border-line bg-canvas flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="p-1 rounded-lg bg-surface border border-line shrink-0">
                    <SwitchGlyph sw={sw} size={30} />
                  </div>
                  <div className="min-w-0 flex-1">
                    {match.badge && (
                      <div className={`font-mono text-[10px] font-semibold leading-tight ${isValue ? 'text-amber-tint' : 'text-amber-accent'}`}>
                        {match.badge}
                      </div>
                    )}
                    <h5 className="text-xs font-bold text-ink leading-snug line-clamp-2 break-words" title={sw.name}>
                      {sw.name}
                    </h5>
                    <div className="text-[10px] font-mono text-subtle tabular-nums">
                      {sw.brand} · <span className="capitalize">{sw.type}</span> · {sw.bottomOutForce}gf
                    </div>
                  </div>
                </div>

                <ul className="space-y-0.5 text-[11px] text-ink-3 leading-snug">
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
                  className="px-2 py-1.5 text-[11px] font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-mid flex items-center gap-1 whitespace-nowrap"
                >
                  <Volume2 className="w-3 h-3 text-amber-accent" /> Key
                </button>
                {onTypingBurst && (
                  <button
                    type="button"
                    onClick={() => onTypingBurst(sw)}
                    className="px-2 py-1.5 text-[11px] font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-mid flex items-center gap-1 whitespace-nowrap"
                  >
                    <AudioLines className="w-3 h-3 text-amber-accent" /> Burst
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectSwitch(sw)}
                  className="flex-1 py-1.5 px-2 text-[11px] font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center justify-center gap-1 whitespace-nowrap transition-opacity"
                >
                  <Layers className="w-3 h-3" /> Tune
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
