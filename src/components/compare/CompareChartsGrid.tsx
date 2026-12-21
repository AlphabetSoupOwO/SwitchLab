import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { SwitchProfile } from '../../types/switch';
import { getReadableSlotColor } from '../../utils/compareSlots';
import { buildSpectrumPath } from '../../utils/spectrumEstimate';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { ForceCurveChart } from '../ForceCurveChart';
import { ProvenanceBadge } from '../ProvenanceBadge';

const BANDS_HZ = [80, 140, 220, 340, 520, 800, 1200, 1800, 2400, 3600, 5200, 7500];

function getPeakHz(bins: number[]): number {
  let maxIdx = 0;
  for (let i = 1; i < bins.length; i++) if (bins[i] > bins[maxIdx]) maxIdx = i;
  return BANDS_HZ[maxIdx] || 220;
}

export interface ChartSlotItem {
  uid: string;
  label: string;
  color: string;
  sw: SwitchProfile;
  spectrum: number[];
  liveFft?: number[] | null;
  liveFftMode?: 'sample' | 'dsp';
  springSwapWeight: number | null;
}

interface CompareChartsGridProps {
  items: ChartSlotItem[];
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function CompareChartsGrid({ items, onOpenVisualGuide }: CompareChartsGridProps) {
  const [showLiveOverlay, setShowLiveOverlay] = useState(true);
  const isDark = useIsDarkTheme();
  const hasAnyLiveFft = items.some((it) => Boolean(it.liveFft));
  const hasLiveWavFft = items.some((it) => Boolean(it.liveFft) && it.liveFftMode === 'sample');
  const hasLiveDspFft = items.some((it) => Boolean(it.liveFft) && it.liveFftMode !== 'sample');
  const fftLabel = hasLiveWavFft && hasLiveDspFft
    ? 'RBJ + Mixed Live FFT'
    : hasLiveWavFft
      ? 'RBJ + Live WAV FFT'
      : 'RBJ + Live DSP FFT';
  const fftTitle = hasLiveWavFft && !hasLiveDspFft
    ? 'Solid lines show modeled RBJ biquad frequency response curves; dashed lines show Web Audio FFT captured from decoded scraped WAV playback (active mods still apply DSP shaping).'
    : hasLiveWavFft && hasLiveDspFft
      ? 'Solid lines show modeled RBJ biquad responses; dashed lines mix Web Audio FFT from decoded WAV playback and synthesized SwitchLab DSP.'
      : 'Solid lines show modeled RBJ biquad responses; dashed lines show Web Audio FFT captured from synthesized SwitchLab DSP playback (not a recorded WAV).';
  const peaks = items.map((it) => getPeakHz(it.liveFft && showLiveOverlay ? it.liveFft : it.spectrum));
  const minPeak = Math.min(...peaks);
  const maxPeak = Math.max(...peaks);

  return (
    <div className="grid grid-cols-1 @2xl/workspace:grid-cols-2 gap-4">
      <div className="bg-surface border border-line rounded-lg p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink">Overlaid Frequency Response</span>
            <ProvenanceBadge
              kind="modeled"
              label={hasAnyLiveFft && showLiveOverlay ? fftLabel : 'Modeled · RBJ Biquad'}
              title={hasAnyLiveFft && showLiveOverlay ? fftTitle : 'Solid lines show modeled RBJ biquad frequency response curves.'}
              showIcon={false}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5 font-mono tabular-nums">
            {items.map((it, idx) => (
              <span key={it.uid} style={{ color: getReadableSlotColor(it.color, isDark) }}>■ {it.label} ({peaks[idx]}Hz)</span>
            ))}
            {hasAnyLiveFft && (
              <button
                type="button"
                onClick={() => setShowLiveOverlay((p) => !p)}
                className={`px-2 py-0.5 rounded border text-[10px] ${showLiveOverlay ? 'border-[#10B981]/60 text-[#047857] dark:text-[#10B981]' : 'border-line-strong text-muted'}`}
              >
                {showLiveOverlay ? 'Live FFT On' : 'Live FFT Off'}
              </button>
            )}
          </div>
        </div>
        <div className="bg-canvas border border-line rounded-md p-2">
          <svg viewBox="0 0 460 190" className="w-full h-auto">
            {[40, 80, 120, 160].map((y) => (
              <line key={y} x1="24" y1={y} x2="436" y2={y} stroke="var(--studio-border-soft)" />
            ))}
            {[...items].reverse().map((it) => (
              <g key={it.uid}>
                <path
                  d={buildSpectrumPath(it.spectrum, 460, 190)}
                  fill="none" stroke={it.color}
                  strokeOpacity={it.liveFft && showLiveOverlay ? 0.35 : 0.9}
                  strokeWidth="2.1" strokeLinejoin="round"
                />
                {showLiveOverlay && it.liveFft && (
                  <path
                    d={buildSpectrumPath(it.liveFft, 460, 190)}
                    fill="none" stroke={it.color} strokeWidth="2.3" strokeDasharray="4 2" strokeLinejoin="round"
                  />
                )}
              </g>
            ))}
            <text x="24" y="182" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">80 Hz</text>
            <text x="145" y="182" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">340 Hz</text>
            <text x="275" y="182" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">1.8 kHz</text>
            <text x="395" y="182" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">7.5 kHz</text>
          </svg>
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span>
            {hasLiveWavFft && !hasLiveDspFft
              ? 'Dashed lines show captured Web Audio FFT from WAV playback.'
              : hasLiveWavFft && hasLiveDspFft
                ? 'Dashed lines mix WAV playback FFT and synthesized DSP FFT.'
                : hasAnyLiveFft
                  ? 'Dashed lines show synthesized DSP playback FFT (no decoded WAV).'
                  : 'Play any slot to capture its live Web Audio FFT overlay.'}
          </span>
          <span className="font-mono tabular-nums text-ink-3">Spread {maxPeak - minPeak} Hz</span>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-ink">Overlaid Force-Displacement Curves</span>
          {onOpenVisualGuide ? (
            <button type="button" onClick={() => onOpenVisualGuide('force-curve')} className="text-cyan-accent hover:text-cyan-tint flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" /> How to Read
            </button>
          ) : (
            <span className="font-mono text-subtle">Crosshair Inspect</span>
          )}
        </div>
        <div className="bg-canvas border border-line rounded-md p-2">
          <ForceCurveChart
            primary={items[0].sw}
            overlays={items.map((it) => ({ sw: it.sw, springSwapWeight: it.springSwapWeight, color: it.color, label: it.label }))}
            height={190}
          />
        </div>
      </div>
    </div>
  );
}
