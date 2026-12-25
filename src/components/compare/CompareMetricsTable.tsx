import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, ProviderSample, SwitchProfile } from '../../types/switch';
import { deriveEffectiveTelemetry } from '../../utils/acousticTelemetry';
import { getReadableSlotColor } from '../../utils/compareSlots';
import { predictBuildCost } from '../../utils/costPredictor';
import { computeMechanicalCalculus } from '../../utils/mechanicalMath';
import { deriveSwitchIntelligence } from '../../utils/switchIntelligence';
import { computeDerivedRatings } from '../../utils/switchProfiler';
import { formatMountPinsLabel } from '../../utils/switchVariants';

export interface MetricsSlotItem {
  uid: string;
  label: string;
  color: string;
  sw: SwitchProfile;
  provider?: ProviderSample;
  mods: ModRackState;
  modSummary: string;
}

interface CompareMetricsTableProps {
  items: MetricsSlotItem[];
  isAdvanced?: boolean;
  showCostPredictor?: boolean;
}

export function CompareMetricsTable({ items, isAdvanced = false, showCostPredictor = false }: CompareMetricsTableProps) {
  const isDark = useIsDarkTheme();
  const ratingsList = items.map((it) => (it.sw.ratings?.quietness !== undefined ? it.sw.ratings : computeDerivedRatings(it.sw)));
  const intels = items.map((it) => deriveSwitchIntelligence(it.sw));

  const rows: Array<{ label: string; values: string[]; mono?: boolean; origin?: string }> = [
    { label: 'Tier & Overall Score (est.)', values: ratingsList.map((r) => `Tier ${r.tierGrade ?? 'A'} · ${r.overall}/100`), mono: true },
    { label: 'Quiet / Speed / Comfort (est.)', values: ratingsList.map((r) => `${r.quietness ?? 65} / ${r.speed ?? 72} / ${r.comfort ?? 74}`), mono: true },
    { label: 'Est. Loudness (modeled)', values: intels.map((n) => `~${n.estDba} dBA (${n.roomVerdict})`), mono: true },
    { label: 'Curve Geometry', values: intels.map((n) => n.curveShapeLabel) },
    { label: 'Recording Source', values: items.map((it) => it.provider?.providerName || 'DSP') },
    { label: 'Mod Setup (simulated)', values: items.map((it) => it.modSummary) },
    { label: 'Actuation Force', values: items.map((it) => `${it.sw.actuationForce} gf`), mono: true },
    {
      label: 'Bottom-Out Force',
      values: items.map((it) => `${!it.mods.bypassed && it.mods.springSwapWeight ? it.mods.springSwapWeight : it.sw.bottomOutForce} gf`),
      mono: true,
    },
    { label: 'Fundamental Pitch', values: items.map((it) => `${it.sw.acousticSignature.fundamentalHz} Hz`), mono: true },
    { label: 'Total Travel', values: items.map((it) => `${it.sw.totalTravel.toFixed(1)} mm`), mono: true },
    { label: 'Mount & Pins', values: items.map((it) => formatMountPinsLabel(it.sw)), mono: true },
    { label: 'Housing / Stem', values: items.map((it) => `${it.sw.stemMaterial} / ${it.sw.bottomHousing}`) },
  ];

  if (showCostPredictor) {
    const costs = items.map((it) => predictBuildCost(it.sw, it.mods));
    rows.splice(4, 0, {
      label: 'Est. Cost Tier',
      values: costs.map((c) => `${c.totalTier.symbols} (${c.totalTier.label}) · Sw ${c.switchTier.symbols} · Cfg ${c.modsTier.symbols}`),
      mono: true,
    });
  }

  if (isAdvanced) {
    const mechs = items.map((it) => computeMechanicalCalculus(it.sw, !it.mods.bypassed ? it.mods.springSwapWeight : null));
    const teles = items.map((it) => deriveEffectiveTelemetry(it.sw, it.mods));
    rows.push(
      { label: 'Bottom-Out Mode', values: items.map((it) => `${it.sw.acousticSignature.bottomOutHz} Hz`), mono: true, origin: 'WAV/Spec' },
      { label: 'Click / Snap Peak', values: items.map((it) => `${it.sw.acousticSignature.clickHz} Hz`), mono: true, origin: 'WAV/Spec' },
      { label: 'Decay Window', values: items.map((it) => `${it.sw.acousticSignature.decayMs} ms`), mono: true, origin: 'WAV/Spec' },
      { label: 'Spectral Centroid', values: teles.map((t) => (t ? `${t.spectralCentroidHz} Hz` : '—')), mono: true, origin: 'FFT/Mod' },
      { label: 'Crest Factor', values: teles.map((t) => (t ? `${t.crestFactorDb} dB` : '—')), mono: true, origin: 'FFT/Mod' },
      { label: 'Spring Rate (k)', values: mechs.map((m) => `${m.springRateGfPerMm} gf/mm`), mono: true, origin: 'CSV/Calc' },
      { label: 'Linearity R²', values: mechs.map((m) => `${m.linearityR2}`), mono: true, origin: 'CSV/Calc' },
      { label: 'Act / Total Work', values: mechs.map((m) => `${m.actuationWorkMj} / ${m.totalWorkMj} mJ`), mono: true, origin: 'Calc' },
      { label: 'Tactile Drop ΔF', values: mechs.map((m) => `${m.tactileDropGf} gf (${m.tactileDropPct}%)`), mono: true, origin: 'CSV/Calc' }
    );
  }

  return (
    <div className="bg-surface border border-line rounded-lg overflow-hidden">
      <div className="sm:hidden divide-y divide-line">
        {rows.map((r) => (
          <div key={r.label} className="p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 font-medium text-muted">
              <span>{r.label}</span>
              {r.origin && <span className="font-mono text-[10px] text-subtle whitespace-nowrap">{r.origin}</span>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {items.map((it, idx) => (
                <div key={it.uid} className="p-2 rounded bg-canvas border border-line-soft min-w-0">
                  <div className="text-[10px] leading-snug truncate" style={{ color: getReadableSlotColor(it.color, isDark) }}>{it.label} · {it.sw.name}</div>
                  <div className={`${r.mono ? 'font-mono tabular-nums' : ''} text-ink mt-0.5 leading-snug break-words`}>{r.values[idx]}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-canvas border-b border-line text-muted">
            <tr>
              <th className="py-2.5 px-4 font-medium">Metric</th>
              {items.map((it) => (
                <th key={it.uid} className="py-2.5 px-4 font-medium" style={{ color: getReadableSlotColor(it.color, isDark) }}>
                  {it.label} · {it.sw.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft font-mono tabular-nums text-ink">
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="py-2.5 px-4 font-sans text-muted">
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <span>{r.label}</span>
                    {r.origin && <span className="font-mono text-[10px] text-subtle whitespace-nowrap">· {r.origin}</span>}
                  </span>
                </td>
                {items.map((it, idx) => (
                  <td key={it.uid} className={`py-2.5 px-4 ${r.mono ? '' : 'font-sans'}`}>{r.values[idx]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-3.5 sm:px-4 py-2 bg-canvas border-t border-line-soft text-[10.5px] text-subtle leading-snug">
        Measured CSV/WAV inputs inform physical specs and spring rate; ratings, dBA, cost tiers, spectral metrics, and active mod states are deterministic SwitchLab estimates/simulations — not per-unit lab measurements.
      </div>
    </div>
  );
}
