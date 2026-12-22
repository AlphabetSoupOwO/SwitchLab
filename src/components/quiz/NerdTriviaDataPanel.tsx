import { Activity } from 'lucide-react';
import type { ForceCurveOverlay } from '../ForceCurveChart';
import { ForceCurveChart } from '../ForceCurveChart';
import type { NerdCompareSubject } from '../../utils/nerdTriviaMetrics';
import type { NerdBandBar, NerdRadarSeries, NerdSpectrumSeries } from '../../utils/nerdTriviaVisuals';
import { NerdTriviaVisualCharts } from './NerdTriviaVisualCharts';

interface NerdTriviaDataPanelProps {
  subjects: NerdCompareSubject[];
  forceOverlays?: ForceCurveOverlay[];
  spectrumOverlays?: NerdSpectrumSeries[];
  radarOverlays?: NerdRadarSeries[];
  bandBars?: NerdBandBar[];
}

export function NerdTriviaDataPanel({
  subjects, forceOverlays, spectrumOverlays, radarOverlays, bandBars,
}: NerdTriviaDataPanelProps) {
  const gridCols =
    subjects.length >= 4
      ? 'md:grid-cols-2 xl:grid-cols-4'
      : subjects.length === 3
        ? 'md:grid-cols-3'
        : subjects.length === 2
          ? 'md:grid-cols-2'
          : '';

  return (
    <div className="space-y-3">
      {forceOverlays && forceOverlays.length > 0 && (
        <div className="p-3 rounded-xl bg-canvas border border-line space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-subtle shrink-0" aria-hidden="true" />
              Force-Travel Telemetry Overlay
            </span>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
              {forceOverlays.map((ov) => (
                <span key={ov.label} className="flex items-center gap-1.5 text-ink-2">
                  <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: ov.color }} />
                  {ov.label}
                </span>
              ))}
            </div>
          </div>
          <ForceCurveChart primary={forceOverlays[0].sw} overlays={forceOverlays} height={175} />
        </div>
      )}

      <NerdTriviaVisualCharts spectrumOverlays={spectrumOverlays} radarOverlays={radarOverlays} bandBars={bandBars} />

      <div className={`grid grid-cols-1 ${gridCols} gap-3 items-stretch`}>
        {subjects.map((sub) => (
          <div key={sub.slotLabel} className="h-full p-3 rounded-xl bg-canvas border border-line space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-line-soft">
              <span className="text-xs font-semibold text-ink">{sub.slotLabel}</span>
              <span className="text-[11px] font-mono text-subtle truncate">{sub.sw.brand === sub.slotLabel ? `${sub.sw.brand} catalog` : sub.sw.name}</span>
            </div>
            <dl className="space-y-1.5 text-xs">
              {sub.metrics.map((m) => (
                <div key={m.label} className="flex items-baseline justify-between gap-2">
                  <dt className="text-[11px] text-subtle shrink-0">{m.label}</dt>
                  <dd className="font-mono text-[11px] tabular-nums text-ink-2 text-right">{m.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}
