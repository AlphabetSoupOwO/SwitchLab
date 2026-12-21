import { ProvenanceBadge } from '../ProvenanceBadge';

export function WikiProvenanceLegend() {
  const tiers = [
    {
      kind: 'measured' as const,
      badge: 'Measured / Scraped',
      whatIsIt: 'External empirical records fetched from public repositories or user-imported sound packs.',
      examples: 'ThereminGoat & SwitchesDB load-cell force CSVs, analyzed WAV recordings (KlinkMac, MonkeySounds, Mechvibes), and SwitchDB polymer specs.',
      caveat: 'Still reflects the original recorder’s microphone, desk, case, and single tested unit—not a controlled laboratory standard across every rig.',
    },
    {
      kind: 'modeled' as const,
      badge: 'Modeled / DSP',
      whatIsIt: 'Deterministic client-side physics and audio synthesis computed inside SwitchLab.',
      examples: 'SwitchLab Physical DSP fallback audio, real-time RBJ biquad/FFT mod filters, 32-band modded spectral curves, spring-swap force curves, interactive walkthrough demos, dBA loudness, ratings, percentiles, and cost tiers.',
      caveat: 'All modded states (lube, PE foam, tape, plate, mount, springs) and derived scores are simulations/estimates—not recordings or measurements of modded hardware.',
    },
    {
      kind: 'curated' as const,
      badge: 'Curated Ref / Fallback',
      whatIsIt: 'Hand-tuned reference baselines and community scorecard anchors used when direct measurements are absent.',
      examples: 'Curated baseline switches, ThereminGoat community scorecard blends, and scraped spec entries without raw WAV audio.',
      caveat: 'Provides consistent reference points across the catalog, with audio playback routed through Physical DSP shaping.',
    },
  ];

  return (
    <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-ink">Measured vs. Modeled Provenance Legend</h3>
        <p className="text-xs text-muted leading-relaxed">
          SwitchLab labels data origin consistently across cards, curves, Compare Lab, and Bracket Shootout so you always know what came from a scraped recording or CSV versus what was simulated or estimated.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {tiers.map((t) => (
          <div key={t.badge} className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-2">
            <ProvenanceBadge kind={t.kind} label={t.badge} />
            <p className="text-xs font-medium text-ink-2 leading-snug">{t.whatIsIt}</p>
            <p className="text-[11px] text-muted leading-relaxed">
              <strong className="text-ink-3 font-medium">Includes:</strong> {t.examples}
            </p>
            <p className="text-[11px] text-subtle leading-relaxed pt-1.5 border-t border-line-soft">
              {t.caveat}
            </p>
          </div>
        ))}
      </div>

      <div className="p-3 rounded-lg bg-canvas border border-line-soft flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted">
        <ProvenanceBadge kind="mixed" label="Mixed Source" />
        <span className="leading-snug">
          Shown in Compare Lab and custom/pinned brackets whenever contenders lack a shared recording rig (different mic/case coloration) or when SwitchLab DSP fallback is used for fairness.
        </span>
      </div>
    </div>
  );
}
