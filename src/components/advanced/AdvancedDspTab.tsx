import { useMemo } from 'react';
import { resolveOverkillMods } from '../../data/advancedModCatalog';
import type { ModRackState, SwitchProfile } from '../../types/switch';
import { deriveEffectiveTelemetry, getActiveDspChainReadout } from '../../utils/acousticTelemetry';
import { ProvenanceBadge } from '../ProvenanceBadge';

interface AdvancedDspTabProps {
  sw: SwitchProfile;
  mods: ModRackState;
}

export function AdvancedDspTab({ sw, mods }: AdvancedDspTabProps) {
  const dsp = useMemo(() => getActiveDspChainReadout(mods), [mods]);
  const tel = useMemo(() => deriveEffectiveTelemetry(sw, mods), [sw, mods]);
  const ov = useMemo(() => resolveOverkillMods(mods), [mods]);
  const sig = sw.acousticSignature;

  const nodes: Array<{ stage: string; type: string; params: string; role: string }> = [
    { stage: '01. Lube Filter', type: 'Lowpass Biquad', params: `${dsp.lubeLpfHz} Hz · Q 0.65`, role: `${ov.lube.label} (${mods.lube205g0}%) attenuates scratch above cutoff` },
    { stage: '02. Tape Mod', type: 'Peaking EQ', params: `${dsp.tapeHz} Hz · Q 1.15 · +${dsp.tapePeakDb} dB`, role: `${mods.tapeMod}-layer ${ov.tape.label} low-mid boost` },
    { stage: '03. PE Switch Foam', type: 'Peaking EQ', params: `${dsp.peFoamHz} Hz · Q ${dsp.peFoamQ} · +${dsp.peFoamPeakDb} dB`, role: `${ov.foam.label} (${mods.peFoam}%) transient presence` },
    { stage: '04. Plate Resonance', type: 'Peaking EQ', params: `${dsp.plateHz} Hz · Q ${dsp.plateQ} · +${dsp.plateDb} dB`, role: `${mods.plateMaterial} plate modal coloration` },
    { stage: '05. Keycap Cavity', type: 'Peaking EQ', params: `${dsp.keycapHz} Hz · Q ${dsp.keycapQ} · +${dsp.keycapDb} dB`, role: `${mods.keycapProfile} acoustic chamber resonance` },
    { stage: '06. Case Mount & Sub', type: 'Peak + Lowshelf', params: `${dsp.mountHz} Hz +${dsp.mountDb} dB · Sub +${dsp.caseSubDb} dB`, role: `${mods.mountStyle} mount & ${ov.dampener.label} sub-bass` },
    { stage: '07. Case Convolver', type: 'IR Wet / Dry Mix', params: `Dry ${dsp.dryGainPct}% · Wet ${dsp.wetMixPct}%`, role: `Case foam (${mods.caseFoam}%) controls hollow chamber reflections` },
    { stage: '08. Bus Compressor', type: 'Dynamics', params: '-9 dB thresh · 3.2:1 · 2ms atk', role: `Controls peak transient headroom (Crest ${tel.crestFactorDb} dB)` },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted">
            Signal Chain Status: <strong className={mods.bypassed ? 'text-muted' : 'text-amber-accent'}>{mods.bypassed ? 'Bypassed (Stock Reference)' : 'Active Web Audio Biquad Chain'}</strong>
          </span>
          <ProvenanceBadge
            kind="modeled"
            label={mods.bypassed ? 'Stock · Bypassed' : 'Simulated · RBJ DSP'}
            title="All 8 DSP stages approximate physical hardware mods mathematically — not recordings of modded switches."
            showIcon={false}
          />
        </div>
        <span className="font-mono text-[11px] text-amber-tint tabular-nums">
          Switch Film: {mods.switchFilm ? 'On (DSP Q/decay sim)' : 'Off'} · Stabs: {mods.stabTuning} · Spring: {mods.springSwapWeight ? `${mods.springSwapWeight}gf (sim)` : `${sw.bottomOutForce}gf stock`}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {nodes.map((n) => (
          <div key={n.stage} className="p-3 rounded-xl bg-canvas border border-line space-y-1">
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <span className="font-semibold text-ink">{n.stage}</span>
              <span className="font-mono text-subtle">{n.type}</span>
            </div>
            <div className="font-mono text-xs text-amber-tint tabular-nums">{n.params}</div>
            <p className="text-[11px] text-muted leading-snug">{n.role}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums pt-2 border-t border-line">
        <div className="p-2.5 rounded-lg bg-canvas border border-line-soft"><span className="block font-sans text-[11px] text-subtle">Stock Fundamental</span><span className="text-ink">{sig.fundamentalHz} Hz</span></div>
        <div className="p-2.5 rounded-lg bg-canvas border border-line-soft"><span className="block font-sans text-[11px] text-subtle">Modded Centroid</span><span className="text-amber-tint">{tel.spectralCentroidHz} Hz</span></div>
        <div className="p-2.5 rounded-lg bg-canvas border border-line-soft"><span className="block font-sans text-[11px] text-subtle">Modded Rolloff</span><span className="text-amber-accent">{tel.spectralRolloffHz} Hz</span></div>
        <div className="p-2.5 rounded-lg bg-canvas border border-line-soft"><span className="block font-sans text-[11px] text-subtle">Effective Decay</span><span className="text-ink">{Math.round(tel.decay60Ms / 1.95)} ms</span></div>
      </div>
    </div>
  );
}
