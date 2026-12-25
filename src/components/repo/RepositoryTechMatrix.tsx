import { HelpCircle } from 'lucide-react';
import type { ProviderSample, SwitchProfile } from '../../types/switch';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { classifyProviderProvenance } from '../../utils/provenance';
import { formatMountPinsLabel } from '../../utils/switchVariants';
import { ForceCurveChart } from '../ForceCurveChart';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { MergedVariantsPanel } from './MergedVariantsPanel';

interface RepositoryTechMatrixProps {
  activeSwitch: SwitchProfile;
  activeProvider?: ProviderSample;
  similarSwitches: SwitchProfile[];
  springSwapWeight?: number | null;
  compareSlotMap?: Map<string, string>;
  onSelectProvider: (providerId: string) => void;
  onSelectSwitch: (id: string) => void;
  onAudition: (sw: SwitchProfile, providerId?: string) => void;
  onToggleCompare: (id: string) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function RepositoryTechMatrix({
  activeSwitch,
  activeProvider,
  similarSwitches,
  springSwapWeight = null,
  compareSlotMap,
  onSelectProvider,
  onSelectSwitch,
  onAudition,
  onToggleCompare,
  onOpenVisualGuide,
}: RepositoryTechMatrixProps) {
  const specRows: Array<[string, string, boolean]> = [
    ['Actuation Force', `${activeSwitch.actuationForce} gf`, true],
    ['Bottom-Out Force', `${springSwapWeight ?? activeSwitch.bottomOutForce} gf${springSwapWeight ? ` (sim; stock ${activeSwitch.bottomOutForce}g)` : ''}`, true],
    ['Pre-Travel / Total', `${activeSwitch.preTravel.toFixed(1)} / ${activeSwitch.totalTravel.toFixed(1)} mm`, true],
    ['Mount & Pins', formatMountPinsLabel(activeSwitch), true],
    ['Stem Polymer', activeSwitch.stemMaterial, false],
    ['Spring Spec', activeSwitch.springSpec, false],
    ['Top Housing', activeSwitch.topHousing, false],
    ['Bottom Housing', activeSwitch.bottomHousing, false],
  ];

  return (
    <div className="@container/tech space-y-5 pt-5 mt-4 border-t border-line min-w-0">
      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 @2xl/tech:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-3 text-xs min-w-0">
        {specRows.map(([label, val, mono]) => (
          <div key={label} className="border-b border-line-soft pb-2 min-w-0">
            <div className="text-subtle mb-0.5">{label}</div>
            <div className={`${mono ? 'font-mono tabular-nums font-medium text-ink' : 'text-ink-2 leading-snug break-words'} text-sm`}>{val}</div>
          </div>
        ))}
      </div>

      <MergedVariantsPanel sw={activeSwitch} />

      <div className="grid grid-cols-1 @3xl/tech:grid-cols-12 gap-4 items-stretch min-w-0">
        <div className="@3xl/tech:col-span-7 bg-canvas border border-line rounded-xl p-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1">
            <span className="font-medium text-ink-3 flex items-center gap-1.5 min-w-0">
              <span>Force-Travel Curve</span>
              {onOpenVisualGuide && (
                <button type="button" onClick={() => onOpenVisualGuide('force-curve')} className="text-[11px] text-amber-accent hover:text-amber-tint flex items-center gap-1 font-normal whitespace-nowrap shrink-0">
                  <HelpCircle className="w-3 h-3 shrink-0" /> How to Read
                </button>
              )}
            </span>
            <span className="font-mono text-[11px] text-subtle whitespace-nowrap shrink-0">
              {activeSwitch.sourceOrigin !== 'curated' && activeSwitch.scrapedMetadata?.csvSourceFormat === 'csv-measured' && (activeSwitch.scrapedMetadata?.csvPointCount || 0) >= 6
                ? `${activeSwitch.scrapedMetadata.csvPointCount} pts · gf/mm`
                : 'gf vs mm'}
            </span>
          </div>
          <ForceCurveChart primary={activeSwitch} springSwapWeight={springSwapWeight} height={165} />
        </div>

        <div className="@3xl/tech:col-span-5 flex flex-col justify-between bg-canvas border border-line rounded-xl p-3 space-y-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-3 min-w-0">
            <span className="truncate">Recording Provider</span>
            {onOpenVisualGuide && (
              <button type="button" onClick={() => onOpenVisualGuide('same-source')} aria-label="Why recording source matters" className="text-subtle hover:text-amber-accent transition-colors shrink-0">
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="space-y-1.5 flex-1 overflow-y-auto studio-scroll max-h-44 min-w-0">
            {activeSwitch.providers.map((prov) => {
              const selected = prov.providerId === activeProvider?.providerId;
              const provInfo = classifyProviderProvenance(prov);
              const badgeLabel = prov.providerId === 'switchlab-dsp' ? 'DSP' : prov.audioUrl ? 'WAV' : provInfo.kind === 'curated' ? 'Ref' : 'Spec';
              return (
                <button
                  key={prov.providerId}
                  type="button"
                  onClick={() => {
                    onSelectProvider(prov.providerId);
                    onAudition(activeSwitch, prov.providerId);
                  }}
                  title={`${prov.providerName} — ${prov.boardContext}. ${provInfo.detail}`}
                  className={`w-full min-w-0 text-left px-2.5 py-2 rounded-lg border transition-colors ${selected ? 'border-amber-mid bg-amber-soft/60 text-ink' : 'border-line-soft bg-surface text-muted hover:text-ink'}`}
                >
                  <div className="flex items-start justify-between gap-2 text-xs font-medium leading-snug min-w-0">
                    <span className="min-w-0 flex-1 line-clamp-2 break-words" title={prov.providerName}>{prov.providerName}</span>
                    <ProvenanceBadge
                      kind={provInfo.kind}
                      label={badgeLabel}
                      title={provInfo.detail}
                      showIcon={false}
                      className="shrink-0 whitespace-nowrap mt-0.5"
                    />
                  </div>
                  <div className="text-[11px] text-subtle leading-snug mt-0.5 break-words" title={prov.boardContext}>{prov.boardContext}</div>
                </button>
              );
            })}
          </div>
          {activeProvider && <div className="pt-2 border-t border-line text-[11px] text-muted leading-snug break-words">Mic: {activeProvider.micSetup}</div>}
        </div>
      </div>

      {similarSwitches.length > 0 && (
        <div className="pt-4 border-t border-line space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink-3">Acoustically Similar Switches</span>
            <span className="text-subtle">Matched by pitch, feel &amp; spring weight</span>
          </div>
          <div className="grid grid-cols-1 @2xl/tech:grid-cols-3 gap-3 items-stretch">
            {similarSwitches.map((sim) => {
              const slotLbl = compareSlotMap?.get(sim.id) ?? null;
              return (
                <div key={sim.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-canvas border border-line min-w-0 h-full">
                  <button type="button" onClick={() => { onSelectSwitch(sim.id); onAudition(sim); }} className="flex items-center gap-2.5 text-left min-w-0 flex-1">
                    <span className="shrink-0 flex items-center justify-center"><SwitchGlyph sw={sim} size={30} /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-ink line-clamp-2 break-words leading-snug" title={sim.name}>{sim.name}</div>
                      <div className="text-[11px] text-muted capitalize leading-snug truncate">{sim.soundProfile} · {sim.bottomOutForce}gf</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(sim.id)}
                    className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border shrink-0 whitespace-nowrap transition-colors ${
                      slotLbl ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold' : 'border-line bg-surface text-muted hover:text-ink'
                    }`}
                  >
                    {slotLbl ? `Slot ${slotLbl}` : 'Compare'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
