import { useMemo } from 'react';
import { FFT_32_BAND_HZ } from '../../audio/telemetryMath';
import { DEFAULT_MOD_RACK } from '../../data/switches';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, SwitchProfile } from '../../types/switch';
import { deriveEffectiveTelemetry, hzToMusicalNote, hzToWavelengthMm } from '../../utils/acousticTelemetry';
import { isModRackActive } from '../../utils/provenance';
import { ProvenanceBadge } from '../ProvenanceBadge';

interface AdvancedAcousticTabProps {
  sw: SwitchProfile;
  mods: ModRackState;
}

export function AdvancedAcousticTab({ sw, mods }: AdvancedAcousticTabProps) {
  const isDark = useIsDarkTheme();
  const stockTel = useMemo(() => deriveEffectiveTelemetry(sw, DEFAULT_MOD_RACK), [sw]);
  const modTel = useMemo(() => deriveEffectiveTelemetry(sw, mods), [sw, mods]);
  const modsActive = isModRackActive(mods);
  const stockMeasured = stockTel.sourceKind === 'measured-wav' || stockTel.sourceKind === 'measured-browser';
  const sig = sw.acousticSignature;
  const cyanStroke = isDark ? '#06B6D4' : '#0891B2';
  const amberStroke = isDark ? '#F59E0B' : '#D97706';
  const stockStroke = isDark ? 'rgba(156,163,175,0.45)' : 'rgba(100,116,139,0.55)';

  const buildPath = (vals: number[], w: number, h: number) => {
    const padX = 18;
    const padY = 14;
    const stepX = (w - padX * 2) / Math.max(1, vals.length - 1);
    return vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${(padX + i * stepX).toFixed(1)} ${(h - padY - (v / 100) * (h - padY * 2)).toFixed(1)}`).join(' ');
  };

  const metrics: Array<[string, string]> = [
    ['Fundamental f0', `${sig.fundamentalHz} Hz (${hzToMusicalNote(sig.fundamentalHz)})`],
    ['Air Wavelength λ0', `${hzToWavelengthMm(sig.fundamentalHz)} mm`],
    ['Bottom-Out Mode', `${sig.bottomOutHz} Hz`],
    ['Top-Out Return', `${sig.topOutHz} Hz`],
    ['Click / Snap Peak', `${sig.clickHz} Hz`],
    ['Spectral Centroid', `${modTel.spectralCentroidHz} Hz`],
    ['85% Spectral Rolloff', `${modTel.spectralRolloffHz} Hz`],
    ['Spectral Flatness', `${modTel.spectralFlatness} (0=tonal)`],
    ['Zero-Crossing Rate', `${modTel.zeroCrossingRateHz} Hz`],
    ['Crest Factor', `${modTel.crestFactorDb} dB`],
    ['Harmonic / Noise', `${modTel.harmonicToNoiseDb} dB`],
    ['Attack / Decay / RT60', `${modTel.attackTimeMs} / ${sig.decayMs} / ${modTel.decay60Ms} ms`],
    ['Thock / Click Bias', `${Math.round(sig.thockBias * 100)}% / ${Math.round(sig.clickPresence * 100)}%`],
    ['Scratch / Ping Index', `${Math.round(sig.scratchFactor * 100)}% / ${Math.round(sig.pingFactor * 100)}%`],
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-canvas border border-line rounded-md p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-ink">32-Band Spectral Curve (Stock vs Modded)</span>
              <ProvenanceBadge
                kind={modsActive || !stockMeasured ? 'modeled' : 'measured'}
                label={modsActive ? 'Active: RBJ Biquad Sim' : stockMeasured ? 'Stock: Measured WAV' : 'Stock: Modeled DSP'}
                title={
                  modsActive
                    ? 'Active (cyan) curve applies deterministic RBJ biquad mod filters on top of the stock curve — simulated, not a recording of modded hardware.'
                    : 'Stock curve uses analyzed WAV FFT telemetry when available, otherwise SwitchLab Physical DSP.'
                }
                showIcon={false}
              />
            </div>
            <span className="font-mono text-[11px] text-muted">
              <span className="text-muted">-- Stock</span> · <span className="text-cyan-accent">— {modsActive ? 'Modded (Sim)' : 'Active'}</span>
            </span>
          </div>
          <svg viewBox="0 0 440 150" className="w-full h-auto">
            {[30, 65, 100, 130].map((y) => (
              <line key={y} x1="18" y1={y} x2="422" y2={y} stroke="var(--studio-border-soft)" />
            ))}
            <path d={buildPath(stockTel.fftBins32, 440, 150)} fill="none" stroke={stockStroke} strokeWidth="1.6" strokeDasharray="3 3" />
            <path d={buildPath(modTel.fftBins32, 440, 150)} fill="none" stroke={cyanStroke} strokeWidth="2.2" strokeLinejoin="round" />
            <text x="18" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">60 Hz</text>
            <text x="148" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">450 Hz</text>
            <text x="275" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">2.4 kHz</text>
            <text x="392" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">12 kHz</text>
          </svg>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted tabular-nums">
            <span>Harmonic Peaks: {modTel.harmonicPeaksHz.map((h) => `${h}Hz`).join(' · ')}</span>
            <span>Sample Rate: {modTel.sampleRateHz} Hz</span>
          </div>
        </div>

        <div className="bg-canvas border border-line rounded-md p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-ink">Transient Decay Envelope (0–90 ms)</span>
              <ProvenanceBadge
                kind={modsActive || !stockMeasured ? 'modeled' : 'measured'}
                label={modsActive ? 'Simulated' : stockMeasured ? 'WAV Envelope' : 'DSP Envelope'}
                title={
                  modsActive
                    ? 'Envelope shape reflects simulated mod damping applied via DSP.'
                    : stockMeasured
                      ? 'Derived from a single-rig scraped WAV recording (non-lab).'
                      : 'Synthesized via SwitchLab Physical DSP.'
                }
                showIcon={false}
              />
            </div>
            <span className="font-mono text-[11px] text-amber-accent">Attack {modTel.attackTimeMs} ms · Decay {sig.decayMs} ms</span>
          </div>
          <svg viewBox="0 0 440 150" className="w-full h-auto">
            {[30, 65, 100, 130].map((y) => (
              <line key={y} x1="18" y1={y} x2="422" y2={y} stroke="var(--studio-border-soft)" />
            ))}
            <path d={buildPath(modTel.waveformEnvelope, 440, 150)} fill="none" stroke={amberStroke} strokeWidth="2.2" strokeLinejoin="round" />
            <text x="18" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">0 ms</text>
            <text x="150" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">30 ms</text>
            <text x="280" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">60 ms</text>
            <text x="396" y="144" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">90 ms</text>
          </svg>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-muted tabular-nums">
            <span>Sub {modTel.bandEnergyPct.subBass}% · Body {modTel.bandEnergyPct.body}% · Pres {modTel.bandEnergyPct.presence}% · Air {modTel.bandEnergyPct.air}%</span>
            <span>{FFT_32_BAND_HZ.length} FFT bands</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[10px] text-subtle leading-snug">
          {modsActive
            ? 'Fundamental, modes, decay, and bias/scratch metrics reflect stock profile; Centroid, Rolloff, Flatness, ZCR, Crest, HNR, Attack & RT60 reflect simulated post-mod RBJ biquad DSP.'
            : stockMeasured
              ? 'Metrics derive from cached single-rig scraped WAV telemetry (non-lab; mic/desk/unit variance applies).'
              : 'All spectral metrics below are SwitchLab Physical DSP-modeled estimates.'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-xs">
          {metrics.map(([label, val]) => (
            <div key={label} className="p-2.5 rounded bg-canvas border border-line-soft">
              <div className="text-[11px] text-subtle">{label}</div>
              <div className="font-mono tabular-nums text-ink font-medium mt-0.5 leading-snug break-words">{val}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
