import { ShieldAlert } from 'lucide-react';
import {
  WIKI_ANOMALY_RULES_ROWS,
  WIKI_DEALBREAKER_ROWS,
  WIKI_QUARANTINE_OUTCOMES,
  WIKI_QUARANTINE_STAGES,
  WIKI_SCALE_FLOORS,
} from '../../data/wikiQuarantineData';

export function WikiQuarantinePanel() {
  return (
    <div className="space-y-4">
      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-accent shrink-0" />
            <span>Switch Quarantine System (Deterministic Gate)</span>
          </h3>
          <p className="text-xs text-muted">
            Isolates broken audio captures and physically impossible switch records before they pollute browsing, comparisons, or brackets—using zero randomness and zero manual guesswork.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WIKI_QUARANTINE_STAGES.map((stage) => (
            <div key={stage.step} className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-1.5">
              <div className="text-[11px] font-mono font-semibold text-amber-accent">STAGE {stage.step}</div>
              <div className="text-xs font-bold text-ink leading-snug">{stage.title}</div>
              <p className="text-xs font-medium text-ink-2 leading-snug">{stage.summary}</p>
              <p className="text-xs text-muted leading-relaxed">{stage.details}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">Stage 02 · Hard Dealbreaker Pass (Score = 100)</h3>
          <p className="text-xs text-muted">
            Checks execute strictly in top-to-bottom order and stop on the first match. Signal cutoffs are calibrated far beyond normal bright or clicky switch recordings.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[540px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="py-2 pr-3 font-semibold">Reason Code</th>
                <th className="py-2 pr-3 font-semibold">Deterministic Trigger</th>
                <th className="py-2 font-semibold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {WIKI_DEALBREAKER_ROWS.map((row) => (
                <tr key={row.reason}>
                  <td className="py-2 pr-3 font-mono text-[11px] text-amber-accent whitespace-nowrap align-top">{row.reason}</td>
                  <td className="py-2 pr-3 text-ink-2 align-top">{row.rule}</td>
                  <td className="py-2 text-muted whitespace-nowrap align-top">{row.effect}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">Stage 03–04 · Anomaly Scoring, MAD Floors &amp; Decision Gate</h3>
          <p className="text-xs text-muted">
            If no dealbreaker fires, SwitchLab sums hard physics/telemetry penalties plus robust MAD z-score penalties (capped at <code className="font-mono text-[11px] text-amber-accent">100</code>).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[560px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="py-2 pr-3 font-semibold">Signal / Rule</th>
                <th className="py-2 pr-3 font-semibold">Condition</th>
                <th className="py-2 pr-3 font-semibold">Points</th>
                <th className="py-2 font-semibold">Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {WIKI_ANOMALY_RULES_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="py-2 pr-3 font-mono text-[11px] text-ink whitespace-nowrap align-top">{row.feature}</td>
                  <td className="py-2 pr-3 text-ink-2 align-top">{row.trigger}</td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-amber-accent whitespace-nowrap align-top">{row.points}</td>
                  <td className="py-2 text-muted align-top">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3 rounded-lg bg-canvas border border-line-soft space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-ink">MAD Dispersion Scale Floors (10 Features)</span>
            <code className="font-mono text-amber-accent">
              quarantined = invertedPhysics || extremeForceRatio || score &gt;= 60 || (extremeCount &gt;= 2 &amp;&amp; score &gt;= 45)
            </code>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {WIKI_SCALE_FLOORS.map((item) => (
              <span
                key={item.feature}
                className="px-2 py-0.5 rounded bg-surface border border-line font-mono text-[10px] text-ink-2"
              >
                {item.feature}: <span className="text-amber-accent">{item.floor}</span>
              </span>
            ))}
          </div>
        </div>

        <ul className="space-y-1.5 pt-2 border-t border-line-soft">
          {WIKI_QUARANTINE_OUTCOMES.map((item) => (
            <li key={item} className="text-xs text-muted leading-relaxed flex gap-2">
              <span className="text-amber-accent shrink-0">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
