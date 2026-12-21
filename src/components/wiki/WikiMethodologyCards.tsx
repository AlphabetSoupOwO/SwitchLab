import {
  WIKI_AUDIO_DSP_ROWS,
  WIKI_DEDUPE_RULES,
  WIKI_PHYSICS_METRICS,
  WIKI_PIPELINE_STAGES,
  WIKI_SOURCE_AUTHORITY_ROWS,
} from '../../data/wikiMethodologyData';

export function WikiPipelineDedupePanel() {
  return (
    <div className="space-y-4">
      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">End-to-End Switch Data Pipeline</h3>
          <p className="text-xs text-muted">
            Every switch in SwitchLab passes through the same deterministic 5-stage pipeline—zero LLM guesswork, 100% reproducible math.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {WIKI_PIPELINE_STAGES.map((stage, idx) => (
            <div
              key={stage.step}
              className={`p-3.5 rounded-lg bg-canvas border border-line-soft space-y-1.5 ${
                idx === WIKI_PIPELINE_STAGES.length - 1 ? 'sm:col-span-2 lg:col-span-2' : ''
              }`}
            >
              <div className="text-[11px] font-mono font-semibold text-amber-accent">STEP {stage.step}</div>
              <div className="text-xs font-bold text-ink leading-snug">{stage.title}</div>
              <p className="text-xs font-medium text-ink-2 leading-snug">{stage.summary}</p>
              <p className="text-xs text-muted leading-relaxed">{stage.details}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">Source Authority &amp; Deduplication Scoring</h3>
          <p className="text-xs text-muted">
            When the same switch appears across multiple scrapers, SwitchLab ranks each copy using base authority plus completeness bonuses—then merges missing assets onto the winner.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[540px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="py-2 pr-3 font-semibold">Source Label</th>
                <th className="py-2 pr-3 font-semibold">Base Weight</th>
                <th className="py-2 pr-3 font-semibold">Evidence Bonus</th>
                <th className="py-2 font-semibold">Primary Data Provided</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {WIKI_SOURCE_AUTHORITY_ROWS.map((row) => (
                <tr key={row.source}>
                  <td className="py-2 pr-3 font-semibold text-ink whitespace-nowrap">{row.source}</td>
                  <td className="py-2 pr-3 font-mono text-amber-accent whitespace-nowrap">{row.baseWeight}</td>
                  <td className="py-2 pr-3 text-ink-2">{row.bonusRule}</td>
                  <td className="py-2 text-muted">{row.provides}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="space-y-1.5 pt-2 border-t border-line-soft">
          {WIKI_DEDUPE_RULES.map((rule) => (
            <li key={rule} className="text-xs text-muted leading-relaxed flex gap-2">
              <span className="text-amber-accent shrink-0">•</span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function WikiPhysicsAudioPanel() {
  return (
    <div className="space-y-4">
      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">Force-Curve Sanitization &amp; Mechanical Calculus</h3>
          <p className="text-xs text-muted">
            Raw load-cell CSVs are cleaned before any spec, tactile bump, spring rate, or energy figure is derived.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[560px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="py-2 pr-3 font-semibold">Calculation</th>
                <th className="py-2 pr-3 font-semibold">Formula / Threshold</th>
                <th className="py-2 font-semibold">What It Tells You</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {WIKI_PHYSICS_METRICS.map((row) => (
                <tr key={row.metric}>
                  <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap align-top">{row.metric}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-amber-accent align-top">{row.formula}</td>
                  <td className="py-2.5 text-muted align-top">{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
        <div>
          <h3 className="text-sm font-bold text-ink">Audio FFT Analysis &amp; Real-Time RBJ Biquad DSP</h3>
          <p className="text-xs text-muted">
            Recorded WAVs are measured with exact spectral math; switches without WAVs fall back to a polymer physics synthesizer. The exact same biquad filter equations drive both live playback and frequency graphs.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[560px]">
            <thead>
              <tr className="border-b border-line text-[11px] text-muted">
                <th className="py-2 pr-3 font-semibold">Stage</th>
                <th className="py-2 pr-3 font-semibold">Window / Range</th>
                <th className="py-2 font-semibold">How It Works</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {WIKI_AUDIO_DSP_ROWS.map((row) => (
                <tr key={row.stage}>
                  <td className="py-2.5 pr-3 font-semibold text-ink whitespace-nowrap align-top">{row.stage}</td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-amber-accent whitespace-nowrap align-top">{row.windowOrRange}</td>
                  <td className="py-2.5 text-muted align-top">{row.howItWorks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
