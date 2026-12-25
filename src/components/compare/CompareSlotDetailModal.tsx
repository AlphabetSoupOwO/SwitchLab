import { AudioLines, Volume2 } from 'lucide-react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { ModRackState, SwitchProfile } from '../../types/switch';
import { getReadableSlotColor } from '../../utils/compareSlots';
import type { CompareSlotCopy } from '../../utils/compareSlotCopy';
import { computeMechanicalCalculus } from '../../utils/mechanicalMath';
import { isModRackActive } from '../../utils/provenance';
import type { SwitchIntelligence } from '../../utils/switchIntelligence';
import type { SwitchQuickSummary } from '../../utils/switchSummary';
import { formatLubeOptionsLabel, formatMountPinsLabel, summarizeMergedVariants } from '../../utils/switchVariants';
import { GlideSheet } from '../GlideSheet';
import { SwitchGlyph } from '../SwitchGlyph';
import { TierGradeBadge } from '../repo/TierGradeBadge';
import { CompareSlotDetailDeltas } from './CompareSlotDetailDeltas';

interface CompareSlotDetailModalProps {
  open: boolean;
  onClose: () => void;
  slotLabel: string;
  accent: string;
  sw: SwitchProfile;
  effectiveMods: ModRackState;
  refSwitch?: SwitchProfile;
  refMods?: ModRackState;
  availableSwitches: SwitchProfile[];
  quick: SwitchQuickSummary;
  intel: SwitchIntelligence;
  slotCopy: CompareSlotCopy;
  bestScraperLabel: string;
  onAudition: () => void;
  onTypingBurst?: () => void;
}

function isKnown(val?: string): boolean {
  return Boolean(val && !/^(unspecified|unknown|n\/a|none|-)$/i.test(val.trim()));
}

export function CompareSlotDetailModal({
  open,
  onClose,
  slotLabel,
  accent,
  sw,
  effectiveMods,
  refSwitch,
  refMods,
  availableSwitches,
  quick,
  intel,
  slotCopy,
  bestScraperLabel,
  onAudition,
  onTypingBurst,
}: CompareSlotDetailModalProps) {
  const isDark = useIsDarkTheme();
  if (!open) return null;

  const slotColor = getReadableSlotColor(accent, isDark);
  const modsActive = isModRackActive(effectiveMods);
  const springSwap = !effectiveMods.bypassed ? effectiveMods.springSwapWeight : null;
  const mech = computeMechanicalCalculus(sw, springSwap);
  const bottomOut = springSwap ? `${springSwap}g swap` : `${sw.bottomOutForce}g`;
  const housingLabel =
    isKnown(sw.topHousing) && isKnown(sw.bottomHousing)
      ? sw.topHousing.toLowerCase() === sw.bottomHousing.toLowerCase()
        ? `All-${sw.bottomHousing}`
        : `${sw.topHousing} / ${sw.bottomHousing}`
      : isKnown(sw.bottomHousing) ? sw.bottomHousing : isKnown(sw.topHousing) ? sw.topHousing : 'Unspecified';
  const variantSummary = summarizeMergedVariants(sw.mergedVariants);
  const topTip = intel.prescriptions[0];

  const specRows: Array<[string, string]> = [
    ['Feel curve', intel.curveShapeLabel],
    ['Effort', `${intel.fatigueClass} · ${mech.totalWorkMj.toFixed(2)} mJ`],
    ['Stem', isKnown(sw.stemMaterial) ? sw.stemMaterial : 'Unspecified'],
    ['Housing', housingLabel],
    ['Pins & lube', `${formatMountPinsLabel(sw)} · ${formatLubeOptionsLabel(sw)}`],
    ...(isKnown(sw.springSpec) ? ([['Spring', sw.springSpec]] as Array<[string, string]>) : []),
    ['Room fit', `${intel.roomVerdict} (~${intel.estDba} dBA)`],
  ];

  const headerContent = (
    <div className="flex items-start gap-3 min-w-0">
      <div className="w-[50px] h-[50px] flex items-center justify-center rounded-xl bg-canvas border border-line shrink-0">
        <SwitchGlyph sw={sw} size={38} detailed />
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: slotColor }} aria-hidden="true" />
            {slotLabel === 'A' ? 'SLOT A · REF' : `SLOT ${slotLabel}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{sw.brand}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            Tier <TierGradeBadge grade={quick.ratings.tierGrade ?? 'A'} />
          </span>
          {modsActive && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-tint font-medium">Mods active</span>
            </>
          )}
        </div>
        <h2 className="text-base sm:text-lg font-bold text-ink leading-snug break-words">{sw.name}</h2>
        <div className="text-[11px] text-subtle font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span>{sw.actuationForce}g / {bottomOut}</span>
          <span aria-hidden="true">·</span>
          <span>{sw.preTravel.toFixed(1)}–{sw.totalTravel.toFixed(1)} mm</span>
          <span aria-hidden="true">·</span>
          <span>{sw.acousticSignature.fundamentalHz} Hz core</span>
          <span aria-hidden="true">·</span>
          <span>~{intel.estDba} dBA est.</span>
        </div>
      </div>
    </div>
  );

  const footerContent = (
    <div className="flex items-center justify-between gap-2 min-w-0">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onAudition}
          className="px-3.5 py-2 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center gap-1.5 whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          Play {slotLabel}
        </button>
        {onTypingBurst && (
          <button
            type="button"
            onClick={onTypingBurst}
            className="px-3 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink-2 hover:text-ink flex items-center gap-1.5 whitespace-nowrap"
          >
            <AudioLines className="w-3.5 h-3.5 shrink-0" />
            Burst
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="px-3.5 py-2 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink hover:border-amber-accent whitespace-nowrap shrink-0"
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
      maxWidthClass="max-w-3xl"
      fitContent
      ariaLabel={`Quick comparison details for ${sw.name}`}
      headerContent={headerContent}
      footerContent={footerContent}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 text-xs min-w-0">
        <div className="md:col-span-6 space-y-4 min-w-0">
          <CompareSlotDetailDeltas
            slotLabel={slotLabel}
            sw={sw}
            effectiveMods={effectiveMods}
            modsActive={modsActive}
            refSwitch={refSwitch}
            refMods={refMods}
            availableSwitches={availableSwitches}
          />
          <section className="space-y-1.5 border-t border-line-soft pt-3">
            <h3 className="text-[11px] font-semibold tracking-wide text-muted">Summary note</h3>
            <p className="text-ink-2 leading-relaxed">{slotCopy.fullNotes}</p>
          </section>
        </div>

        <div className="md:col-span-6 md:pl-6 md:border-l md:border-line-soft space-y-4 min-w-0">
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold tracking-wide text-muted">Build &amp; feel</h3>
            <dl className="divide-y divide-line-soft border-t border-line-soft">
              {specRows.map(([label, val]) => (
                <div key={label} className="py-1.5 flex items-baseline justify-between gap-3 text-[11.5px] min-w-0">
                  <dt className="text-subtle shrink-0">{label}</dt>
                  <dd className="text-ink-2 text-right leading-snug break-words min-w-0">{val}</dd>
                </div>
              ))}
            </dl>
            {variantSummary.length > 0 && (
              <p className="text-[11px] text-subtle leading-snug">
                Also listed as: <span className="text-ink-2">{variantSummary.join(' · ')}</span>
              </p>
            )}
          </section>

          <section className="space-y-1.5 border-t border-line-soft pt-3">
            <h3 className="text-[11px] font-semibold tracking-wide text-muted">Best fit</h3>
            <div className="space-y-1.5">
              {intel.useCases.slice(0, 3).map((uc) => (
                <div key={uc.id} className="flex items-baseline justify-between gap-2 text-[11.5px]">
                  <span className="text-ink-2 min-w-0 truncate">
                    {uc.label}
                    <span className="text-subtle"> · {uc.note}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] font-medium text-ink shrink-0">{uc.score}</span>
                </div>
              ))}
            </div>
          </section>

          {topTip && (
            <section className="space-y-1 border-t border-line-soft pt-3">
              <h3 className="text-[11px] font-semibold tracking-wide text-muted">
                {topTip.priority === 'optional' ? 'Tuning note' : 'Quick mod idea'}
              </h3>
              <p className="text-[11.5px] text-ink-2 leading-snug">
                <span className="font-medium text-ink">{topTip.title}</span> — {topTip.impactLabel}
              </p>
            </section>
          )}
        </div>
      </div>

      <footer className="mt-4 pt-3 border-t border-line-soft text-[11px] text-subtle leading-relaxed flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
        <p className="min-w-0">
          Catalog: <span className="font-mono text-muted">{bestScraperLabel}</span>
          {' · '}
          {intel.evidenceSignals.join(' · ')}
          {' · '}~dBA, scores{modsActive ? ' & active mods' : ''} are modeled estimates.
        </p>
        <p className="shrink-0 text-subtle">
          Deep curves &amp; specs: Charts / Spec Table.
        </p>
      </footer>
    </GlideSheet>
  );
}
