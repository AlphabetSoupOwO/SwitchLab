import { Layers } from 'lucide-react';
import type { SwitchProfile } from '../../types/switch';
import { formatLubeOptionsLabel, formatMountPinsLabel } from '../../utils/switchVariants';

interface MergedVariantsPanelProps {
  sw: SwitchProfile;
}

export function MergedVariantsPanel({ sw }: MergedVariantsPanelProps) {
  const v = sw.mergedVariants;
  if (!v) return null;

  const rows: Array<{ label: string; value: string; mono?: boolean }> = [];
  if (v.mountPins.length > 1) {
    rows.push({ label: 'Pin Varieties', value: formatMountPinsLabel(sw), mono: true });
  }
  if (v.factoryLubedOptions.length > 1) {
    rows.push({ label: 'Factory Lube Options', value: formatLubeOptionsLabel(sw) });
  }
  if (v.forcePairs && v.forcePairs.length > 1) {
    rows.push({ label: 'Reported Forces', value: v.forcePairs.join(' · '), mono: true });
  }
  if (v.travelPairs && v.travelPairs.length > 1) {
    rows.push({ label: 'Reported Travel', value: v.travelPairs.join(' · '), mono: true });
  }
  if (v.springSpecs && v.springSpecs.length > 1) {
    rows.push({ label: 'Spring Variants', value: v.springSpecs.join(' · ') });
  }
  if (v.polymers) {
    const parts: string[] = [];
    if (v.polymers.stems.length > 1) parts.push(`Stem: ${v.polymers.stems.join(' / ')}`);
    if (v.polymers.tops.length > 1) parts.push(`Top: ${v.polymers.tops.join(' / ')}`);
    if (v.polymers.bottoms.length > 1) parts.push(`Bottom: ${v.polymers.bottoms.join(' / ')}`);
    if (parts.length > 0) rows.push({ label: 'Alternate Polymers', value: parts.join(' · ') });
  }
  if (v.recordingNotes && v.recordingNotes.length > 0) {
    rows.push({ label: 'Sample Keycap / Context', value: v.recordingNotes.join(' · ') });
  }

  if (rows.length === 0) return null;

  return (
    <div className="rounded-xl bg-canvas border border-amber-mid/45 p-3 space-y-2 text-xs min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-ink">
          <Layers className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          <span>Preserved Variant Specs</span>
        </div>
        <span className="text-[11px] text-muted">
          Retained from merged duplicate listings so no hardware detail is lost
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 @2xl/tech:grid-cols-3 gap-x-4 gap-y-2">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0 border-l-2 border-amber-mid/60 pl-2.5">
            <div className="text-[10px] uppercase tracking-wide text-subtle">{row.label}</div>
            <div className={`text-[11px] text-ink-2 leading-snug break-words mt-0.5 ${row.mono ? 'font-mono tabular-nums text-amber-tint' : ''}`}>
              {row.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
