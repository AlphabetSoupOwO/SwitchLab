import { useMemo, useState } from 'react';
import { useIsDarkTheme } from '../hooks/useThemeMode';
import type { SwitchProfile } from '../types/switch';
import { getReadableSlotColor } from '../utils/compareSlots';
import { CHART_PAD, MAX_MM, createCurveScales, findNearestForcePoint, getSpringAdjustedCurve } from '../utils/forceCurveGeometry';
import { classifyForceCurveProvenance } from '../utils/provenance';
import { ProvenanceBadge } from './ProvenanceBadge';

export interface ForceCurveOverlay {
  sw: SwitchProfile;
  springSwapWeight?: number | null;
  color: string;
  label: string;
}

interface ForceCurveChartProps {
  primary: SwitchProfile;
  secondary?: SwitchProfile | null;
  springSwapWeight?: number | null;
  overlays?: ForceCurveOverlay[];
  height?: number;
}

export function ForceCurveChart({ primary, secondary, springSwapWeight = null, overlays, height = 190 }: ForceCurveChartProps) {
  const [hoverMm, setHoverMm] = useState<number | null>(null);
  const isDark = useIsDarkTheme();
  const w = 440;
  const h = height;

  const series = useMemo(() => {
    const items: ForceCurveOverlay[] = overlays && overlays.length > 0
      ? overlays
      : [
          { sw: primary, springSwapWeight, color: '#F59E0B', label: primary.name },
          ...(secondary ? [{ sw: secondary, springSwapWeight: null, color: '#06B6D4', label: secondary.name }] : []),
        ];
    return items.map((item) => ({
      ...item,
      curve: getSpringAdjustedCurve(item.sw, item.springSwapWeight ?? null),
    }));
  }, [overlays, primary, secondary, springSwapWeight]);

  const stockCleanCurve = useMemo(() => getSpringAdjustedCurve(primary, null), [primary]);
  const maxGf = useMemo(() => {
    let peak = 0;
    for (const s of series) {
      for (const pt of s.curve) if (pt.gf > peak) peak = pt.gf;
    }
    return peak > 98 ? 120 : 100;
  }, [series]);
  const yTicks = maxGf > 100 ? [20, 40, 60, 80, 100, 120] : [20, 40, 60, 80, 100];
  const { plotW, toX, toY, buildPath } = createCurveScales(w, h, maxGf);

  const hoverPoints = useMemo(() => {
    if (hoverMm === null) return null;
    return series.map((s) => ({
      label: s.label,
      color: s.color,
      springSwapWeight: s.springSwapWeight,
      pt: findNearestForcePoint(s.curve, hoverMm),
    }));
  }, [hoverMm, series]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * w;
    setHoverMm(Math.max(0, Math.min(MAX_MM, ((relX - CHART_PAD.left) / plotW) * MAX_MM)));
  };

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto cursor-crosshair select-none" onMouseMove={handleMouseMove} onMouseLeave={() => setHoverMm(null)}>
        {yTicks.map((gf) => (
          <g key={gf}>
            <line x1={CHART_PAD.left} y1={toY(gf)} x2={w - CHART_PAD.right} y2={toY(gf)} stroke="var(--studio-border-soft)" strokeWidth="1" />
            <text x={CHART_PAD.left - 6} y={toY(gf) + 3} textAnchor="end" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">{gf}g</text>
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((mm) => (
          <g key={mm}>
            <line x1={toX(mm)} y1={CHART_PAD.top} x2={toX(mm)} y2={h - CHART_PAD.bottom} stroke="var(--studio-border-soft)" strokeWidth="1" />
            <text x={toX(mm)} y={h - 8} textAnchor="middle" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">{mm}mm</text>
          </g>
        ))}

        <line x1={toX(series[0].sw.preTravel)} y1={CHART_PAD.top} x2={toX(series[0].sw.preTravel)} y2={h - CHART_PAD.bottom} stroke="rgba(245, 158, 11, 0.45)" strokeDasharray="3 3" strokeWidth="1" />
        {!overlays && springSwapWeight && <path d={buildPath(stockCleanCurve)} fill="none" stroke="rgba(245,158,11,0.38)" strokeDasharray="3 3" strokeWidth="1.4" />}
        {[...series].reverse().map((s, idx) => (
          <path key={`${s.label}-${idx}`} d={buildPath(s.curve)} fill="none" stroke={s.color} strokeWidth={idx === series.length - 1 ? '2.4' : '2'} strokeLinejoin="round" />
        ))}

        {hoverPoints && (
          <g>
            <line x1={toX(hoverPoints[0].pt.mm)} y1={CHART_PAD.top} x2={toX(hoverPoints[0].pt.mm)} y2={h - CHART_PAD.bottom} stroke="var(--studio-border-strong)" strokeWidth="1" />
            {hoverPoints.map((hp, idx) => (
              <circle key={`${hp.label}-${idx}`} cx={toX(hp.pt.mm)} cy={toY(hp.pt.gf)} r="3.8" fill={hp.color} />
            ))}
          </g>
        )}
      </svg>

      {hoverPoints && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-ink-3 px-1">
          <span>Travel {hoverPoints[0].pt.mm.toFixed(2)} mm</span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            {hoverPoints.map((hp, idx) => (
              <span key={`${hp.label}-${idx}`} style={{ color: getReadableSlotColor(hp.color, isDark) }}>
                {hp.label}{hp.springSwapWeight ? ` (${hp.springSwapWeight}g)` : ''}: {hp.pt.gf} gf
              </span>
            ))}
          </div>
        </div>
      )}

      {(() => {
        const primaryItem = overlays && overlays.length > 0 ? overlays[0] : null;
        const primaryProv = classifyForceCurveProvenance(
          primaryItem?.sw ?? primary,
          primaryItem ? (primaryItem.springSwapWeight ?? null) : springSwapWeight
        );
        const multiProvs = overlays && overlays.length > 1
          ? overlays.map((o) => classifyForceCurveProvenance(o.sw, o.springSwapWeight ?? null))
          : null;
        const allMeasured = multiProvs ? multiProvs.every((p) => p.kind === 'measured') : false;
        const someMeasured = multiProvs ? multiProvs.some((p) => p.kind === 'measured') : false;
        const badgeKind = multiProvs
          ? allMeasured
            ? 'measured'
            : someMeasured
              ? 'mixed'
              : 'modeled'
          : primaryProv.kind;
        const badgeLabel = multiProvs
          ? allMeasured
            ? 'Measured CSVs'
            : someMeasured
              ? 'Mixed CSV / Modeled'
              : 'Modeled Curves'
          : primaryProv.label;
        const badgeTitle = multiProvs
          ? allMeasured
            ? 'All overlaid curves come from scraped single-rig load-cell CSVs (non-lab; unit variance applies).'
            : someMeasured
              ? 'Mix of scraped single-rig load-cell CSVs and modeled or spring-swapped curves (not per-unit lab recordings).'
              : 'All overlaid curves are parametric estimates or spring-swap simulations — not lab CSVs.'
          : primaryProv.detail;

        return (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 px-0.5 text-[10px] text-subtle">
            <ProvenanceBadge kind={badgeKind} label={badgeLabel} title={badgeTitle} />
            <span className="font-mono">
              {!overlays && springSwapWeight ? 'Dashed = stock · Hover to inspect' : 'Hover to inspect gf / mm'}
            </span>
          </div>
        );
      })()}
    </div>
  );
}
