import { useMemo } from 'react';
import { Download } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import { computeMechanicalCalculus } from '../../utils/mechanicalMath';
import { classifyForceCurveProvenance } from '../../utils/provenance';
import { ForceCurveChart } from '../ForceCurveChart';
import { ProvenanceBadge } from '../ProvenanceBadge';

interface AdvancedMechanicsTabProps {
  sw: SwitchProfile;
  springSwapWeight: number | null;
}

export function AdvancedMechanicsTab({ sw, springSwapWeight }: AdvancedMechanicsTabProps) {
  const calc = useMemo(() => computeMechanicalCalculus(sw, springSwapWeight), [sw, springSwapWeight]);

  const exportCsv = () => {
    const header = 'travel_mm,force_gf,stiffness_gf_per_mm\n';
    const rows = calc.slopeSeries.map((r) => `${r.mm},${r.gf},${r.slopeGfMm}`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sw.id}-force-curve.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis: Array<[string, string]> = [
    ['Preload Force', `${calc.preloadGf} gf`],
    ['Spring Rate (k)', `${calc.springRateGfPerMm} gf/mm`],
    ['Actuation Work', `${calc.actuationWorkMj} mJ`],
    ['Total Stroke Work', `${calc.totalWorkMj} mJ`],
    ['Early Tactile Peak', `${calc.peakEarlyGf} gf`],
    ['Tactile Drop ΔF', calc.tactileDropGf > 0 ? `${calc.tactileDropGf} gf (${calc.tactileDropPct}%)` : '0 gf (Linear)'],
    ['Bump Span / Ratio', calc.bumpSpanMm > 0 ? `${calc.bumpSpanMm} mm · ${calc.travelRatioPct}%` : `Linear · ${calc.travelRatioPct}%`],
    ['Snapback Index', `${calc.snapbackIndex} / 100`],
    ['Linearity R²', `${calc.linearityR2} ${calc.hysteresisGf !== null ? `· Δ${calc.hysteresisGf}gf hyst` : ''}`],
    ['Impact Ek / v', `${calc.kineticEnergyMj} mJ · ${calc.impactVelocityMs} m/s`],
  ];

  const curveProv = classifyForceCurveProvenance(sw, springSwapWeight);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle">
        <div className="flex flex-wrap items-center gap-2">
          <ProvenanceBadge kind={curveProv.kind} label={curveProv.label} title={curveProv.detail} showIcon={false} />
          <span>
            {curveProv.kind === 'measured'
              ? 'Curve slopes/work integrate single-rig CSV data; Snapback & Impact Ek / v are modeled heuristics.'
              : 'All KPIs, slopes, Snapback, and Impact Ek / v are modeled estimates — not per-unit lab tests.'}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
        {kpis.map(([label, val]) => (
          <div key={label} className="p-2.5 rounded-lg bg-canvas border border-line-soft">
            <div className="text-[11px] text-subtle">{label}</div>
            <div className="font-mono tabular-nums text-ink font-medium mt-0.5">{val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6 bg-canvas border border-line rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">Force-Displacement Integral Curve</span>
            <span className="font-mono text-[11px] text-amber-accent">{calc.totalWorkMj} mJ total work</span>
          </div>
          <ForceCurveChart primary={sw} springSwapWeight={springSwapWeight} height={175} />
        </div>

        <div className="lg:col-span-6 bg-canvas border border-line rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">Sampled Travel Table ({calc.slopeSeries.length} pts)</span>
            <button
              type="button"
              onClick={exportCsv}
              className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1 transition-colors"
            >
              <Download className="w-3 h-3" /> Export CSV
            </button>
          </div>
          <div className="max-h-44 overflow-y-auto border border-line-soft rounded">
            <table className="w-full text-[11px] font-mono tabular-nums text-left">
              <thead className="bg-surface text-muted sticky top-0">
                <tr>
                  <th className="py-1.5 px-2.5">Travel (mm)</th>
                  <th className="py-1.5 px-2.5">Force (gf)</th>
                  <th className="py-1.5 px-2.5">Slope dF/dx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft text-ink-3">
                {calc.slopeSeries.map((row, idx) => {
                  const isTerminalStop =
                    idx === calc.slopeSeries.length - 1 &&
                    calc.slopeSeries.length >= 5 &&
                    row.gf - calc.slopeSeries[idx - 1].gf >= 8 &&
                    row.gf - calc.slopeSeries[idx - 1].gf >
                      Math.max(6, (calc.slopeSeries[idx - 1].gf - calc.slopeSeries[idx - 2].gf) * 2.1);
                  return (
                    <tr key={row.mm} className={isTerminalStop ? 'bg-amber-soft/25' : undefined}>
                      <td className="py-1 px-2.5">{row.mm.toFixed(2)}</td>
                      <td className="py-1 px-2.5 text-amber-accent">{row.gf}</td>
                      <td className={`py-1 px-2.5 ${row.slopeGfMm < 0 ? 'text-amber-tint' : 'text-muted'}`}>
                        {row.slopeGfMm > 0 ? `+${row.slopeGfMm}` : row.slopeGfMm} gf/mm
                        {isTerminalStop && (
                          <span className="ml-1.5 font-sans text-[10px] text-amber-tint" title="Terminal housing-stop uptick — excluded from spring rate (k) and Linearity R²">
                            (stop)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-subtle leading-snug">
            Steep final <span className="font-mono">dF/dx</span> steps (e.g. <span className="font-mono">3.75 → 4.00 mm</span>) reflect the bottom-out housing stop — excluded from <span className="font-mono">k</span> and Linearity <span className="font-mono">R²</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
