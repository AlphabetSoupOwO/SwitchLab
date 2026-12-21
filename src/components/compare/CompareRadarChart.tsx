import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor } from '../../utils/compareSlots';
import { computeModdedRatingsVector } from '../../utils/modRatings';
import { ProvenanceBadge } from '../ProvenanceBadge';

export interface RadarSlotItem {
  uid: string;
  label: string;
  color: string;
  sw: SwitchProfile;
  mods: ModRackState;
  modSummary: string;
}

const AXES = ['Warmth', 'Crispness', 'Smoothness', 'Control', 'Quietness', 'Speed'] as const;

export function CompareRadarChart({ items }: { items: RadarSlotItem[] }) {
  const isDark = useIsDarkTheme();
  const vectors = items.map((it) => ({ ...it, vec: computeModdedRatingsVector(it.sw, it.mods) }));
  const cx = 135;
  const cy = 115;
  const rMax = 78;

  const pointAt = (idx: number, val: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
    const r = (Math.max(10, Math.min(100, val)) / 100) * rMax;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };

  const polygonFor = (vals: number[]) =>
    vals.map((v, i) => pointAt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');

  return (
    <div className="bg-surface border border-[#06B6D4]/30 rounded-lg p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">6-Axis Acoustic &amp; Mechanical Radar</span>
          <ProvenanceBadge
            kind="modeled"
            label="Modeled Est."
            title="All 6 radar axes (including active mod adjustments) are deterministic SwitchLab heuristic estimates — not per-unit lab measurements."
            showIcon={false}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
          {items.map((it) => (
            <span key={it.uid} style={{ color: getReadableSlotColor(it.color, isDark) }}>■ {it.label} · {it.sw.name}</span>
          ))}
        </div>
      </div>
      <p className="text-[10px] text-subtle leading-snug">
        Radar scores model stock profiles plus active mod simulations — use as directional guidance, not lab measurements.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 bg-canvas border border-line rounded-md p-2">
          <svg viewBox="0 0 270 230" className="w-full max-w-[260px] mx-auto h-auto">
            {[25, 50, 75, 100].map((ring) => (
              <polygon
                key={ring}
                points={AXES.map((_, i) => pointAt(i, ring).map((n) => n.toFixed(1)).join(',')).join(' ')}
                fill="none" stroke="var(--studio-border)" strokeWidth="1"
              />
            ))}
            {AXES.map((label, i) => {
              const [lx, ly] = pointAt(i, 120);
              const [px, py] = pointAt(i, 100);
              return (
                <g key={label}>
                  <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--studio-border)" strokeWidth="1" />
                  <text x={lx} y={ly + 3} textAnchor="middle" fill="var(--studio-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">
                    {label}
                  </text>
                </g>
              );
            })}
            {[...vectors].reverse().map((v) => (
              <polygon
                key={v.uid} points={polygonFor(v.vec)}
                fill={v.color} fillOpacity="0.14" stroke={v.color} strokeWidth="2"
              />
            ))}
          </svg>
        </div>

        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs tabular-nums">
          {AXES.map((axis, idx) => (
            <div key={axis} className="p-2.5 rounded bg-canvas border border-line space-y-1">
              <div className="font-sans text-[11px] text-subtle">{axis}</div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
                {vectors.map((v) => (
                  <span key={v.uid} style={{ color: getReadableSlotColor(v.color, isDark) }}>{v.label} {v.vec[idx]}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
