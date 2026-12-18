import { AlertTriangle, CheckCircle2, Wrench } from 'lucide-react';
import {
  WIKI_COMPATIBILITY_RULES,
  WIKI_STARTER_TOOLKIT,
  WIKI_TROUBLESHOOTING,
} from '../../data/wikiChecklistData';
import { WIKI_BOARD_SIZES } from '../../data/wikiHardwareData';

interface WikiBuyingTroubleshootSectionProps {
  showBuying: boolean;
  showTroubleshooting: boolean;
}

export function WikiBuyingTroubleshootSection({
  showBuying,
  showTroubleshooting,
}: WikiBuyingTroubleshootSectionProps) {
  return (
    <div className="space-y-8">
      {showBuying && (
        <section id="wiki-buying" className="space-y-4 scroll-mt-20">
          <div className="space-y-0.5">
            <h2 className="text-xl font-bold text-ink">06. Buying &amp; Compatibility Rules</h2>
            <p className="text-sm text-muted">
              Read these 5 quick checks before ordering switches so everything snaps in cleanly on the first try.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {WIKI_COMPATIBILITY_RULES.map((rule) => (
              <article key={rule.id} className="bg-surface border border-line rounded-xl p-4 space-y-1.5 studio-card">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-accent shrink-0 mt-0.5" />
                  <h3 className="text-sm font-bold text-ink leading-snug">{rule.title}</h3>
                </div>
                <p className="text-xs font-medium text-amber-accent leading-snug">{rule.rule}</p>
                <p className="text-xs text-muted leading-relaxed">{rule.detail}</p>
              </article>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
              <h3 className="text-sm font-bold text-ink">How Many Switches to Buy (By Size)</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-line text-[11px] text-muted">
                      <th className="py-1.5 pr-2 font-semibold">Size</th>
                      <th className="py-1.5 pr-2 font-semibold">Keys</th>
                      <th className="py-1.5 font-semibold">Order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-soft">
                    {WIKI_BOARD_SIZES.map((row) => (
                      <tr key={row.size}>
                        <td className="py-2 pr-2 font-semibold text-ink">{row.size}</td>
                        <td className="py-2 pr-2 font-mono text-muted">{row.keyCount}</td>
                        <td className="py-2 font-mono text-amber-accent font-medium">{row.recommendedOrder}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-6 bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
              <div className="flex items-center gap-1.5 text-sm font-bold text-ink">
                <Wrench className="w-4 h-4 text-amber-accent shrink-0" />
                <span>Minimalist Toolkit (What Actually Matters)</span>
              </div>
              <div className="space-y-2">
                {WIKI_STARTER_TOOLKIT.map((tool) => (
                  <div key={tool.name} className="p-2.5 rounded-lg bg-canvas border border-line-soft space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink">{tool.name}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          tool.needed === 'Must-Have'
                            ? 'bg-amber-soft border-amber-mid text-amber-tint'
                            : 'bg-surface border-line text-muted'
                        }`}
                      >
                        {tool.needed}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted leading-snug">{tool.why}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {showTroubleshooting && (
        <section id="wiki-troubleshooting" className="space-y-4 scroll-mt-20">
          <div className="space-y-0.5">
            <h2 className="text-xl font-bold text-ink">07. Troubleshooting Guide</h2>
            <p className="text-sm text-muted">
              Common mechanical keyboard quirks—and the exact 5-minute fix for each.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {WIKI_TROUBLESHOOTING.map((item) => (
              <article key={item.id} className="bg-surface border border-line rounded-xl p-4 space-y-2 studio-card">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-accent shrink-0 mt-0.5" />
                  <h3 className="text-sm font-bold text-ink leading-snug">{item.symptom}</h3>
                </div>
                <div className="text-xs text-muted">
                  <span className="font-semibold text-ink-2">Why: </span>
                  {item.cause}
                </div>
                <div className="p-2.5 rounded-lg bg-canvas border border-line-soft text-xs text-ink-2 leading-relaxed">
                  <span className="font-semibold text-amber-accent">Fix: </span>
                  {item.fix}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
