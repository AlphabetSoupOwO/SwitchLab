import {
  WIKI_MODDED_DELTAS,
  WIKI_OVERALL_NOTES,
  WIKI_PREDICTIONS_LIST,
  WIKI_QUIZ_LOGIC,
  WIKI_RATING_AXES,
} from '../../data/wikiMethodologyExtras';

export function WikiRatingsPanel() {
  return (
    <div className="space-y-4">
      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">8 Derived Rating Axes &amp; Overall Grade Formula</h3>
          <p className="text-xs text-muted">
            SwitchLab blends physical specs, FFT audio telemetry, polymer properties, and empirical scorecards onto a consistent 0–100 scale.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[580px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="py-2 pr-3 font-semibold">Axis</th>
                <th className="py-2 pr-3 font-semibold">Clamp</th>
                <th className="py-2 pr-3 font-semibold">Calculation Summary</th>
                <th className="py-2 font-semibold">Composite Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {WIKI_RATING_AXES.map((row) => (
                <tr key={row.axis}>
                  <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap align-top">{row.axis}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-amber-accent whitespace-nowrap align-top">{row.clamp}</td>
                  <td className="py-2.5 pr-3 text-muted align-top">{row.formulaSummary}</td>
                  <td className="py-2.5 text-ink-2 whitespace-nowrap align-top">{row.compositeWeight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pt-2 border-t border-line-soft space-y-1">
          {WIKI_OVERALL_NOTES.map((note) => (
            <p key={note} className="text-xs text-muted leading-relaxed flex gap-2">
              <span className="text-amber-accent shrink-0">•</span>
              <span>{note}</span>
            </p>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">6-Axis Modded Radar Deltas</h3>
          <p className="text-xs text-muted">
            When you change plates, keycaps, mounts, lube, foam, tape, springs, films, or force-break in the Sound Modulator, SwitchLab recalculates [Warmth, Crispness, Smoothness, Control, Quietness, Speed] live.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {WIKI_MODDED_DELTAS.map((item) => (
            <div key={item.modFactor} className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
              <div className="text-xs font-bold text-ink">{item.modFactor}</div>
              <p className="text-xs text-muted leading-relaxed">{item.effect}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WikiPredictionsQuizPanel() {
  return (
    <div className="space-y-4">
      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">Predictions, Percentiles &amp; Heuristics</h3>
          <p className="text-xs text-muted">
            Every estimate shows its underlying heuristic or measurement evidence—nothing is hidden inside a black box.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {WIKI_PREDICTIONS_LIST.map((item) => (
            <div key={item.title} className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink">{item.title}</span>
                <span className="text-[11px] font-mono text-amber-accent shrink-0">{item.badge}</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">{item.howComputed}</p>
              <p className="text-[11px] font-medium text-ink-2 leading-relaxed">{item.thresholds}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">10-Point Switch Finder Quiz &amp; 3-Row Engine</h3>
          <p className="text-xs text-muted">
            How SwitchLab ranks Best Matches, discovers lower-cost Value Picks, and crafts Calculated Wildcards.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[540px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="py-2 pr-3 font-semibold">Output Layer</th>
                <th className="py-2 pr-3 font-semibold">Score / Filter</th>
                <th className="py-2 font-semibold">Exact Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {WIKI_QUIZ_LOGIC.map((row) => (
                <tr key={row.component}>
                  <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap align-top">{row.component}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-amber-accent whitespace-nowrap align-top">{row.points}</td>
                  <td className="py-2.5 text-muted align-top">{row.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
