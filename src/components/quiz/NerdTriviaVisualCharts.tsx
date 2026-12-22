import { BarChart3, Compass, Radio } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import { getReadableSlotColor } from '../../utils/compareSlots';
import type { NerdBandBar, NerdRadarSeries, NerdSpectrumSeries } from '../../utils/nerdTriviaVisuals';
import { buildSpectrumPath } from '../../utils/spectrumEstimate';

interface NerdTriviaVisualChartsProps {
  spectrumOverlays?: NerdSpectrumSeries[];
  radarOverlays?: NerdRadarSeries[];
  bandBars?: NerdBandBar[];
}

const AXES = ['Warmth', 'Crisp', 'Smooth', 'Control', 'Stiff', 'Decay'] as const;

export function NerdTriviaVisualCharts({ spectrumOverlays, radarOverlays, bandBars }: NerdTriviaVisualChartsProps) {
  const isDark = useIsDarkTheme();
  const cx = 135;
  const cy = 112;
  const rMax = 76;
  const pointAt = (idx: number, val: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
    const r = (Math.max(10, Math.min(100, val)) / 100) * rMax;
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pointAt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');

  if (!spectrumOverlays?.length && !radarOverlays?.length && !bandBars?.length) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      {spectrumOverlays && spectrumOverlays.length > 0 && (
        <div className="p-3 rounded-xl bg-canvas border border-line space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-subtle shrink-0" aria-hidden="true" />
              Frequency Spectrum (80Hz – 7.5kHz)
            </span>
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px]">
              {spectrumOverlays.map((sp) => (
                <span key={sp.label} style={{ color: getReadableSlotColor(sp.color, isDark) }}>■ {sp.label}</span>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 460 180" className="w-full h-auto">
            {[36, 72, 108, 144].map((y) => (
              <line key={y} x1="24" y1={y} x2="436" y2={y} stroke="var(--studio-border-soft)" />
            ))}
            {[...spectrumOverlays].reverse().map((sp) => (
              <path key={sp.label} d={buildSpectrumPath(sp.bins, 460, 180)} fill="none" stroke={sp.color} strokeWidth="2.3" strokeLinejoin="round" />
            ))}
            <text x="24" y="173" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">80 Hz</text>
            <text x="145" y="173" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">340 Hz</text>
            <text x="275" y="173" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">1.8 kHz</text>
            <text x="395" y="173" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">7.5 kHz</text>
          </svg>
        </div>
      )}

      {radarOverlays && radarOverlays.length > 0 && (
        <div className="p-3 rounded-xl bg-canvas border border-line space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-subtle shrink-0" aria-hidden="true" />
              6-Axis Mechanical &amp; Acoustic Radar
            </span>
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px]">
              {radarOverlays.map((rd) => (
                <span key={rd.label} style={{ color: getReadableSlotColor(rd.color, isDark) }}>■ {rd.label}</span>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 270 224" className="w-full max-w-[255px] mx-auto h-auto">
            {[25, 50, 75, 100].map((ring) => (
              <polygon key={ring} points={AXES.map((_, i) => pointAt(i, ring).map((n) => n.toFixed(1)).join(',')).join(' ')} fill="none" stroke="var(--studio-border)" strokeWidth="1" />
            ))}
            {AXES.map((lbl, i) => {
              const [lx, ly] = pointAt(i, 120);
              const [px, py] = pointAt(i, 100);
              return (
                <g key={lbl}>
                  <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--studio-border)" strokeWidth="1" />
                  <text x={lx} y={ly + 3} textAnchor="middle" fill="var(--studio-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">{lbl}</text>
                </g>
              );
            })}
            {[...radarOverlays].reverse().map((rd) => (
              <polygon key={rd.label} points={poly(rd.values)} fill={rd.color} fillOpacity="0.16" stroke={rd.color} strokeWidth="2.1" />
            ))}
          </svg>
        </div>
      )}

      {bandBars && bandBars.length > 0 && (
        <div className={`p-3 rounded-xl bg-canvas border border-line space-y-2.5 ${(!spectrumOverlays?.length && !radarOverlays?.length) || (spectrumOverlays?.length && radarOverlays?.length) ? 'lg:col-span-2' : ''}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-subtle shrink-0" aria-hidden="true" />
              4-Band Spectral Energy Distribution
            </span>
            <span className="font-mono text-[10px] text-subtle">Sub-Bass · Body · Presence · Air</span>
          </div>
          <div className="space-y-2">
            {bandBars.map((b) => (
              <div key={b.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="font-semibold text-ink">{b.label}</span>
                  <span className="text-muted">{b.subBass}% / {b.body}% / {b.presence}% / {b.air}%</span>
                </div>
                <div className="h-2.5 rounded overflow-hidden flex border border-line-soft bg-surface">
                  <div style={{ width: `${b.subBass}%` }} className="bg-[#F59E0B]" title={`Sub-Bass ${b.subBass}%`} />
                  <div style={{ width: `${b.body}%` }} className="bg-[#06B6D4]" title={`Body ${b.body}%`} />
                  <div style={{ width: `${b.presence}%` }} className="bg-[#6366F1]" title={`Presence ${b.presence}%`} />
                  <div style={{ width: `${b.air}%` }} className="bg-[#E11D48]" title={`Air ${b.air}%`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
