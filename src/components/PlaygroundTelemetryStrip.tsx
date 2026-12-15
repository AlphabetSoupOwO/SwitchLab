import { useMemo } from 'react';
import type { ComplexityLevel, ModRackState, SwitchProfile } from '../types/switch';
import { deriveEffectiveTelemetry, getActiveDspChainReadout, hzToMusicalNote } from '../utils/acousticTelemetry';
import { computeMechanicalCalculus } from '../utils/mechanicalMath';
import { BuildCostStrip } from './BuildCostStrip';

interface PlaygroundTelemetryStripProps {
  sw: SwitchProfile;
  mods: ModRackState;
  wpm: number;
  keystrokes: number;
  complexity?: ComplexityLevel;
  showCostPredictor?: boolean;
}

export function PlaygroundTelemetryStrip({ sw, mods, wpm, keystrokes, complexity = 'advanced', showCostPredictor = false }: PlaygroundTelemetryStripProps) {
  const springWeight = !mods.bypassed ? mods.springSwapWeight : null;
  const mech = useMemo(() => computeMechanicalCalculus(sw, springWeight), [sw, springWeight]);
  const tel = useMemo(() => deriveEffectiveTelemetry(sw, mods), [sw, mods]);
  const dsp = useMemo(() => getActiveDspChainReadout(mods), [mods]);

  const keysPerMin = wpm > 0 ? wpm * 5 : 0;
  const workRateMjPerMin = Math.round(keysPerMin * mech.totalWorkMj);
  const cumulativeWorkMj = Number((keystrokes * mech.totalWorkMj).toFixed(1));

  return (
    <div className="space-y-2.5">
      {showCostPredictor && <BuildCostStrip sw={sw} mods={mods} variant="spotlight" />}
      {complexity === 'advanced' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-md bg-canvas border border-[#06B6D4]/30 font-mono text-[11px] tabular-nums">
          <div>
            <span className="block font-sans text-[10px] text-subtle">Stroke Work / Rate</span>
            <span className="text-amber-accent font-semibold">{mech.totalWorkMj} mJ/key · k={mech.springRateGfPerMm}</span>
          </div>
          <div>
            <span className="block font-sans text-[10px] text-subtle">Session Effort</span>
            <span className="text-ink font-semibold">{cumulativeWorkMj} mJ ({workRateMjPerMin} mJ/m)</span>
          </div>
          <div>
            <span className="block font-sans text-[10px] text-subtle">Pitch &amp; Centroid</span>
            <span className="text-cyan-accent font-semibold">{sw.acousticSignature.fundamentalHz} Hz ({hzToMusicalNote(sw.acousticSignature.fundamentalHz)}) · {tel.spectralCentroidHz} Hz</span>
          </div>
          <div>
            <span className="block font-sans text-[10px] text-subtle">Active DSP Filter</span>
            <span className="text-ink-3 font-semibold">LPF {dsp.lubeLpfHz} Hz · Wet {dsp.wetMixPct}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
