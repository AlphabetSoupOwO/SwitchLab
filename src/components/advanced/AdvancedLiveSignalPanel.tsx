import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, RotateCcw } from 'lucide-react';
import { acousticEngine } from '../../audio/acousticEngine';
import { FFT_32_BAND_HZ } from '../../audio/telemetryMath';
import { useAcousticPhase } from '../../hooks/useAcousticPhase';
import type { ModRackState, PhaseEvent, SwitchProfile } from '../../types/switch';
import { deriveEffectiveTelemetry, hzToMusicalNote, hzToWavelengthMm } from '../../utils/acousticTelemetry';
import { isModRackActive } from '../../utils/provenance';
import { ProvenanceBadge } from '../ProvenanceBadge';

interface AdvancedLiveSignalPanelProps {
  sw: SwitchProfile;
  mods: ModRackState;
  recentEvents?: PhaseEvent[];
}

export function AdvancedLiveSignalPanel({ sw, mods, recentEvents: propEvents }: AdvancedLiveSignalPanelProps) {
  const phaseStore = useAcousticPhase();
  const recentEvents = propEvents ?? phaseStore.recentEvents;
  const [live32, setLive32] = useState<number[] | null>(null);
  const [liveSourceMode, setLiveSourceMode] = useState<'sample' | 'dsp' | null>(null);
  const [peakHold32, setPeakHold32] = useState<number[]>(() => new Array(32).fill(0));
  const modeled = useMemo(() => deriveEffectiveTelemetry(sw, mods), [sw, mods]);
  const latestEvent = recentEvents[0];
  const latestModeRef = useRef<'sample' | 'dsp' | null>(latestEvent?.sourceMode ?? null);
  latestModeRef.current = latestEvent?.sourceMode ?? null;
  const activeUntilRef = useRef<number>(0);

  if (phaseStore.currentPhase !== 'idle' || phaseStore.lastTriggerAt > 0) {
    activeUntilRef.current = Math.max(activeUntilRef.current, performance.now() + 1200);
  }

  useEffect(() => {
    if (performance.now() >= activeUntilRef.current) return;
    let rafId = 0;
    let bins: Uint8Array<ArrayBuffer> | null = null;
    const tick = () => {
      const analyser = acousticEngine.getAnalyser();
      if (analyser) {
        if (!bins || bins.length !== analyser.frequencyBinCount) {
          bins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        }
        analyser.getByteFrequencyData(bins);
        const nyquist = analyser.context.sampleRate / 2;
        const binHz = nyquist / bins.length;
        const sampled = FFT_32_BAND_HZ.map((hz) => {
          const c = Math.max(1, Math.min(bins!.length - 2, Math.round(hz / binHz)));
          const v = Math.max(bins![c - 1], bins![c], bins![c + 1]);
          return Math.round((v / 255) * 100);
        });
        const maxVal = Math.max(...sampled);
        if (maxVal > 4) {
          setLive32(sampled);
          setLiveSourceMode(latestModeRef.current);
          setPeakHold32((prev) => prev.map((p, i) => Math.max(p, sampled[i])));
        }
      }
      if (performance.now() < activeUntilRef.current) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phaseStore.currentPhase, phaseStore.lastTriggerAt]);

  const modsActive = isModRackActive(mods);
  const liveIsRealUnmoddedSample = Boolean(live32 && liveSourceMode === 'sample' && !modsActive);
  const displayBins = live32 || modeled.fftBins32;
  const peakBandIdx = displayBins.reduce((best, val, i, arr) => (val > arr[best] ? i : best), 0);
  const peakHz = FFT_32_BAND_HZ[peakBandIdx] || sw.acousticSignature.fundamentalHz;

  return (
    <div className="bg-surface border border-line rounded-xl p-3.5 sm:p-4 space-y-3 studio-card">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Activity className="w-4 h-4 text-amber-accent shrink-0" />
          <h3 className="text-xs sm:text-sm font-semibold text-ink">32-Band Log-FFT &amp; Spectral Telemetry</h3>
          <ProvenanceBadge
            kind={
              live32
                ? liveIsRealUnmoddedSample
                  ? 'measured'
                  : 'modeled'
                : modsActive || modeled.sourceKind === 'dsp-modeled'
                  ? 'modeled'
                  : 'measured'
            }
            label={
              live32
                ? liveIsRealUnmoddedSample
                  ? 'Live FFT · Scraped WAV'
                  : modsActive
                    ? 'Live FFT · Mod Sim'
                    : 'Live FFT · DSP Synth'
                : modsActive
                  ? 'Modeled · RBJ Biquad'
                  : modeled.sourceKind === 'measured-wav'
                    ? 'Measured WAV'
                    : modeled.sourceKind === 'measured-browser'
                      ? 'Measured Audio'
                      : 'Modeled DSP'
            }
            title={
              live32
                ? liveIsRealUnmoddedSample
                  ? 'Web Audio AnalyserNode FFT of a stock scraped WAV sample (single-rig, non-lab recording).'
                  : modsActive
                    ? 'Web Audio AnalyserNode FFT capturing simulated RBJ biquad mod output — not a recording of modded hardware.'
                    : 'Web Audio AnalyserNode FFT capturing SwitchLab Physical DSP synthesis — not a recorded switch.'
                : modsActive
                  ? 'Simulated post-mod spectrum computed via SwitchLab RBJ biquad filter magnitude math.'
                  : 'Stock FFT spectrum derived from analyzed single-rig WAV audio when available, otherwise physical DSP.'
            }
            showIcon={false}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums">
          <span className="text-muted">Peak <strong className="text-amber-accent">{peakHz} Hz</strong> ({hzToMusicalNote(peakHz)} · λ {hzToWavelengthMm(peakHz)}mm)</span>
          <button
            type="button"
            onClick={() => { setLive32(null); setLiveSourceMode(null); setPeakHold32(new Array(32).fill(0)); }}
            className="px-2 py-1 rounded border border-line-strong bg-canvas text-muted hover:text-ink flex items-center gap-1"
            title="Clear peak-hold trace"
          >
            <RotateCcw className="w-3 h-3" /> Reset Peak
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-8 bg-canvas border border-line rounded-lg p-2.5 flex flex-col justify-between">
          <div className="h-24 flex items-end gap-[2px]">
            {displayBins.map((val, idx) => {
              const hold = peakHold32[idx] || 0;
              const hz = FFT_32_BAND_HZ[idx];
              const barColor =
                hz < 250
                  ? 'bg-cta'
                  : hz < 1200
                    ? 'bg-cta/85'
                    : hz < 4000
                      ? 'bg-cta/65'
                      : 'bg-cta/45';
              return (
                <div key={hz} className="relative flex-1 h-full flex items-end" title={`${hz} Hz: ${val}% (Peak hold ${hold}%)`}>
                  {hold > 4 && (
                    <div className="absolute left-0 right-0 h-[2px] bg-amber-accent" style={{ bottom: `${Math.min(98, hold)}%` }} />
                  )}
                  <div className={`w-full rounded-t-[1px] transition-all duration-75 opacity-90 ${barColor}`} style={{ height: `${Math.max(4, val)}%` }} />
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-subtle pt-1.5 border-t border-line-soft mt-1.5 tabular-nums">
            <span>60 Hz</span><span>250 Hz</span><span>650 Hz</span><span>1.8 kHz</span><span>4.5 kHz</span><span>12 kHz</span>
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
          <div className="p-2 rounded bg-canvas border border-line">
            <div className="text-[10px] text-subtle">Centroid / Rolloff</div>
            <div className="text-ink font-semibold mt-0.5">{modeled.spectralCentroidHz} / {modeled.spectralRolloffHz} Hz</div>
          </div>
          <div className="p-2 rounded-lg bg-canvas border border-line">
            <div className="text-[10px] text-subtle">Crest / HNR</div>
            <div className="text-amber-tint font-semibold mt-0.5">{modeled.crestFactorDb} dB · {modeled.harmonicToNoiseDb} dB</div>
          </div>
          <div className="p-2 rounded-lg bg-canvas border border-line">
            <div className="text-[10px] text-subtle">Attack / RT60</div>
            <div className="text-ink font-semibold mt-0.5">{modeled.attackTimeMs} ms · {modeled.decay60Ms} ms</div>
          </div>
          <div className="p-2 rounded-lg bg-canvas border border-line">
            <div className="text-[10px] text-subtle">ZCR / Flatness</div>
            <div className="text-amber-accent font-semibold mt-0.5">{modeled.zeroCrossingRateHz} Hz · {modeled.spectralFlatness}</div>
          </div>
          <div className="col-span-2 p-2 rounded-lg bg-canvas border border-line space-y-1">
            <div className="flex justify-between text-[10px] text-subtle">
              <span>Energy Distribution</span>
              <span>{latestEvent ? `${latestEvent.travelMm.toFixed(1)}mm / ${latestEvent.forceGf}gf` : `${modeled.sampleRateHz / 1000} kHz`}</span>
            </div>
            <div className="flex h-1.5 rounded-sm overflow-hidden bg-panel">
              <div className="bg-cta" style={{ width: `${modeled.bandEnergyPct.subBass}%` }} title={`Sub-Bass <250Hz: ${modeled.bandEnergyPct.subBass}%`} />
              <div className="bg-cta/80" style={{ width: `${modeled.bandEnergyPct.body}%` }} title={`Body 250-1.2kHz: ${modeled.bandEnergyPct.body}%`} />
              <div className="bg-cta/55" style={{ width: `${modeled.bandEnergyPct.presence}%` }} title={`Presence 1.2-4kHz: ${modeled.bandEnergyPct.presence}%`} />
              <div className="bg-cta/30" style={{ width: `${modeled.bandEnergyPct.air}%` }} title={`Air 4k+Hz: ${modeled.bandEnergyPct.air}%`} />
            </div>
            <div className="flex justify-between text-[10px] text-muted">
              <span>Sub {modeled.bandEnergyPct.subBass}%</span>
              <span>Body {modeled.bandEnergyPct.body}%</span>
              <span>Pres {modeled.bandEnergyPct.presence}%</span>
              <span>Air {modeled.bandEnergyPct.air}%</span>
            </div>
          </div>
        </div>
      </div>
      <p className="text-[10px] text-subtle leading-snug pt-1 border-t border-line-soft">
        KPI tiles display {modsActive ? 'simulated post-mod RBJ biquad telemetry' : modeled.sourceKind === 'dsp-modeled' ? 'SwitchLab DSP-modeled telemetry' : 'cached single-rig WAV telemetry'} — bars switch to live AnalyserNode capture during playback.
      </p>
    </div>
  );
}
