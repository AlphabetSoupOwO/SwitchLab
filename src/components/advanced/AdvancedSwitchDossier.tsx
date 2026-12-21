import { useState } from 'react';
import { Activity, Cpu, Database, Gauge } from 'lucide-react';
import type { ModRackState, SwitchProfile } from '../../types/switch';
import type { DuplicateClusterInfo } from '../../utils/switchDeduplicator';
import { AdvancedAcousticTab } from './AdvancedAcousticTab';
import { AdvancedDspTab } from './AdvancedDspTab';
import { AdvancedMechanicsTab } from './AdvancedMechanicsTab';
import { AdvancedSourceDossierTab } from './AdvancedSourceDossierTab';

type DossierTab = 'acoustic' | 'mechanics' | 'dsp' | 'source';

interface AdvancedSwitchDossierProps {
  sw: SwitchProfile;
  mods: ModRackState;
  allSwitches?: SwitchProfile[];
  cluster?: DuplicateClusterInfo;
  showCostPredictor?: boolean;
  onSelectSwitch?: (id: string) => void;
}

const TABS: Array<{ id: DossierTab; label: string; icon: typeof Activity }> = [
  { id: 'acoustic', label: 'Acoustic Signal & Harmonics', icon: Activity },
  { id: 'mechanics', label: 'Force-Curve Calculus', icon: Gauge },
  { id: 'dsp', label: 'DSP Transfer Chain', icon: Cpu },
  { id: 'source', label: 'Scraped Source Dossier', icon: Database },
];

export function AdvancedSwitchDossier({ sw, mods, allSwitches, cluster, showCostPredictor = false, onSelectSwitch }: AdvancedSwitchDossierProps) {
  const [tab, setTab] = useState<DossierTab>('acoustic');
  const springWeight = !mods.bypassed ? mods.springSwapWeight : null;

  return (
    <section className="pt-4 mt-4 border-t border-line space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-xs sm:text-sm font-semibold text-ink">Advanced Engineering &amp; Source Dossier</h3>
          <p className="text-[11px] text-muted">Full derived spectral telemetry, mechanical work integrals, DSP node parameters &amp; raw scraped records</p>
        </div>

        <div
          role="tablist"
          aria-label="Engineering dossier tabs"
          className="flex items-center sm:flex-wrap gap-1 p-1 rounded-lg bg-canvas border border-line overflow-x-auto no-scrollbar max-w-full"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`px-2.5 py-2 sm:py-1.5 text-[11px] font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                tab === id ? 'bg-amber-soft text-amber-tint border border-amber-mid' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'acoustic' && <AdvancedAcousticTab sw={sw} mods={mods} />}
      {tab === 'mechanics' && <AdvancedMechanicsTab sw={sw} springSwapWeight={springWeight} />}
      {tab === 'dsp' && <AdvancedDspTab sw={sw} mods={mods} />}
      {tab === 'source' && <AdvancedSourceDossierTab sw={sw} allSwitches={allSwitches} cluster={cluster} showCostPredictor={showCostPredictor} onSelectSwitch={onSelectSwitch} />}
    </section>
  );
}
