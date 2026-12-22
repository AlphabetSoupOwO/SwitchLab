import { Volume2 } from 'lucide-react';
import type { ModRackState, SwitchProfile } from '../../types/switch';
import type { CompareSlotCopy } from '../../utils/compareSlotCopy';
import type { SwitchIntelligence } from '../../utils/switchIntelligence';
import { isModRackActive } from '../../utils/provenance';
import type { SwitchQuickSummary } from '../../utils/switchSummary';
import { GlideSheet } from '../GlideSheet';
import { SwitchGlyph } from '../SwitchGlyph';
import { TierGradeBadge } from '../repo/TierGradeBadge';

interface CompareSlotDetailModalProps {
  open: boolean;
  onClose: () => void;
  slotLabel: string;
  sw: SwitchProfile;
  effectiveMods: ModRackState;
  quick: SwitchQuickSummary;
  intel: SwitchIntelligence;
  slotCopy: CompareSlotCopy;
  bestScraperLabel: string;
  onAudition: () => void;
}

export function CompareSlotDetailModal({
  open,
  onClose,
  slotLabel,
  sw,
  effectiveMods,
  quick,
  intel,
  slotCopy,
  bestScraperLabel,
  onAudition,
}: CompareSlotDetailModalProps) {
  if (!open) return null;

  const modsActive = isModRackActive(effectiveMods);
  const bottomOut = !effectiveMods.bypassed && effectiveMods.springSwapWeight
    ? `${effectiveMods.springSwapWeight}g swap`
    : `${sw.bottomOutForce}g`;

  const headerContent = (
    <div className="flex items-start gap-3 min-w-0">
      <div className="p-1.5 rounded-lg bg-canvas border border-line shrink-0">
        <SwitchGlyph sw={sw} size={42} detailed />
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-muted">
          <span>SLOT {slotLabel} DETAILS</span>
          <span>·</span>
          <span>{sw.brand}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            Tier <TierGradeBadge grade={quick.ratings.tierGrade ?? 'A'} />
          </span>
        </div>
        <h2 className="text-base font-bold text-ink leading-snug break-words">{sw.name}</h2>
        <div className="text-[11px] text-ink-3 font-mono tabular-nums">
          {sw.actuationForce}g / {bottomOut} · {sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)}mm · ~{intel.estDba} dBA est.
        </div>
      </div>
    </div>
  );

  const footerContent = (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={onAudition}
        className="px-3.5 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center gap-1.5 whitespace-nowrap"
      >
        <Volume2 className="w-3.5 h-3.5" />
        Play {slotLabel}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="px-3.5 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-accent whitespace-nowrap"
      >
        Close
      </button>
    </div>
  );

  return (
    <GlideSheet
      open={open}
      onClose={onClose}
      layout="center"
      maxWidthClass="max-w-lg"
      ariaLabel={`Full notes and caveats for ${sw.name}`}
      headerContent={headerContent}
      footerContent={footerContent}
    >
      <div className="space-y-3.5 text-xs">
        <section className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted">Full Notes</h3>
          <p className="text-ink-2 leading-relaxed">{slotCopy.fullNotes}</p>
        </section>

        <section className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted">Materials &amp; Build</h3>
          <p className="text-ink-2 leading-relaxed">{slotCopy.fullMaterials}</p>
          <p className="text-[11px] text-muted leading-relaxed">{intel.polymerVerdict}</p>
          <div className="pt-1 border-t border-line-soft text-[11px] text-muted flex flex-wrap gap-x-3 gap-y-1">
            <span>Curve: <span className="text-ink-2">{intel.curveShapeLabel}</span></span>
            <span>Lube: <span className="text-ink-2">{sw.factoryLubed ? 'Factory-lubed' : 'Dry / stock'}</span></span>
            <span>Best for: <span className="text-ink-2">{quick.bestFor}</span></span>
          </div>
        </section>

        <section className="p-3 rounded-lg bg-canvas border border-line-soft space-y-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>Score &amp; Source Caveats</span>
            <span className="font-mono normal-case font-normal text-subtle">Catalog: {bestScraperLabel}</span>
            {modsActive && (
              <span className="font-mono normal-case font-medium text-amber-tint">· Mod Sim Active</span>
            )}
          </h3>
          <ul className="list-disc list-inside space-y-0.5 text-[11px] text-muted leading-relaxed">
            {modsActive && <li>Active mods are simulated via real-time RBJ biquad DSP, not hardware recordings.</li>}
            {slotCopy.caveats.map((caveat) => (
              <li key={caveat}>{caveat}</li>
            ))}
          </ul>
        </section>
      </div>
    </GlideSheet>
  );
}
