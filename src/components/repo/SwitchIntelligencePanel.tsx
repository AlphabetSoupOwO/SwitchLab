import { Check, Wand2 } from 'lucide-react';
import { DEFAULT_MOD_RACK } from '../../data/modPresets';
import type { ComplexityLevel, ModRackState, SwitchProfile } from '../../types/switch';
import type { ModPrescription, SwitchIntelligence } from '../../utils/switchIntelligence';
import type { CatalogPercentiles } from '../../utils/switchPercentiles';
import { ProvenanceBadge } from '../ProvenanceBadge';

interface SwitchIntelligencePanelProps {
  sw: SwitchProfile;
  intel: SwitchIntelligence;
  percentiles: CatalogPercentiles;
  complexity: ComplexityLevel;
  mods: ModRackState;
  onApplyMods?: (next: ModRackState, sw: SwitchProfile) => void;
}

export function SwitchIntelligencePanel({
  sw, intel, percentiles, complexity, mods, onApplyMods,
}: SwitchIntelligencePanelProps) {
  if (complexity === 'simple') return null;
  const isStudioPlus = complexity === 'pro' || complexity === 'advanced';
  const visibleUseCases = isStudioPlus ? intel.useCases : intel.useCases.slice(0, 3);
  const visiblePrescriptions = isStudioPlus ? intel.prescriptions : intel.prescriptions.slice(0, 1);

  const applyPrescription = (rx: ModPrescription) => {
    if (!onApplyMods) return;
    onApplyMods({ ...DEFAULT_MOD_RACK, ...mods, ...rx.modsPatch, bypassed: false }, sw);
  };

  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-canvas border border-line space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-ink">Autonomous Switch Conclusions</span>
          <ProvenanceBadge
            kind="modeled"
            label="Modeled Est."
            title="Estimated dBA, peer percentiles, fatigue class, and mod prescriptions are deterministic heuristic models — not per-unit lab measurements."
            showIcon={false}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] tabular-nums text-muted">
          <span className="text-amber-accent font-medium" title="Modeled acoustic loudness estimate (not SPL-meter measured)">~{intel.estDba} dBA est. ({intel.roomVerdict})</span>
          {isStudioPlus && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-tint">{intel.curveShapeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{intel.fatigueClass} ({intel.energyPer1000KeysJ} J / 1k keys)</span>
            </>
          )}
        </div>
      </div>

      <p className="text-xs text-ink-3 leading-relaxed">
        {intel.polymerVerdict}
        {isStudioPlus && (
          <span className="text-muted">
            {' '}Compared with {percentiles.peerCount} {percentiles.peerLabel}, it is{' '}
            {percentiles.heavierThanPct >= 50
              ? `heavier than ${Math.min(99, percentiles.heavierThanPct)}%`
              : `lighter than ${Math.min(99, 100 - percentiles.heavierThanPct)}%`}{' '}
            and{' '}
            {percentiles.deeperPitchThanPct >= 50
              ? `deeper in pitch than ${Math.min(99, percentiles.deeperPitchThanPct)}%`
              : `higher in pitch than ${Math.min(99, 100 - percentiles.deeperPitchThanPct)}%`}.
            {intel.isLongPole ? ' Shortened long-pole travel sharpens bottom-out focus.' : ''}
            {intel.isSpeedTrigger ? ' Early actuation distance rewards rapid double-taps.' : ''}
          </span>
        )}
      </p>

      <div className={`grid grid-cols-1 min-[440px]:grid-cols-2 ${isStudioPlus ? '@2xl/workspace:grid-cols-5' : '@2xl/workspace:grid-cols-3'} gap-2`}>
        {visibleUseCases.map((uc) => (
          <div key={uc.id} className="p-2 rounded bg-surface border border-line-soft space-y-1">
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <span className="font-medium text-ink truncate">{uc.label}</span>
              <span className="font-mono tabular-nums font-semibold text-amber-accent">{uc.score}</span>
            </div>
            <div className="text-[10px] text-subtle leading-snug">{uc.note}</div>
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-1 border-t border-line-soft">
        <div className="text-[11px] font-medium text-muted">
          {isStudioPlus ? 'Diagnosed Mod Prescriptions' : 'Top Suggested Mod'}
        </div>
        <div className={`grid grid-cols-1 ${visiblePrescriptions.length >= 3 ? '@2xl/workspace:grid-cols-3' : visiblePrescriptions.length === 2 ? '@2xl/workspace:grid-cols-2' : ''} gap-2.5 sm:gap-2`}>
          {visiblePrescriptions.map((rx) => (
            <div key={rx.id} className="p-3 sm:p-2.5 rounded-lg bg-surface border border-line-soft flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-semibold text-ink leading-snug">{rx.title}</span>
                  <span className="font-mono text-[10px] text-amber-tint">{rx.impactLabel}</span>
                </div>
                <p className="text-[11px] text-muted leading-snug">{rx.reason}</p>
              </div>
              {onApplyMods && (
                <button
                  type="button"
                  onClick={() => applyPrescription(rx)}
                  className="w-full sm:w-auto sm:self-start justify-center px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs sm:text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  {mods.bypassed ? <Wand2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" /> : <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3" />}
                  Apply Suggested Build
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
