import type { AcousticPhase, BaselineId, ComplexityLevel, ModRackState, PhaseEvent, SwitchProfile } from '../types/switch';
import { AcousticPhaseRibbon } from './AcousticPhaseRibbon';
import { AdvancedLiveSignalPanel } from './advanced/AdvancedLiveSignalPanel';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { SimpleStageCard } from './SimpleStageCard';
import { SwitchStemVisualizer } from './SwitchStemVisualizer';

interface StudioVisualStageProps {
  activeSwitch: SwitchProfile;
  currentPhase: AcousticPhase;
  recentEvents: PhaseEvent[];
  complexity: ComplexityLevel;
  mods: ModRackState;
  baselineId: BaselineId;
  onStemDown: () => void;
  onStemUp: () => void;
  onChangeBaseline: (id: BaselineId) => void;
  onToggleBypass: () => void;
  onAudition: () => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}

export function StudioVisualStage({
  activeSwitch,
  currentPhase,
  recentEvents,
  complexity,
  mods,
  baselineId,
  onStemDown,
  onStemUp,
  onChangeBaseline,
  onToggleBypass,
  onAudition,
  onOpenVisualGuide,
}: StudioVisualStageProps) {
  return (
    <section className="grid grid-cols-1 @xl/workspace:grid-cols-12 gap-4 items-stretch">
      <div className="min-w-0 @xl/workspace:col-span-5 @3xl/workspace:col-span-4">
        <SwitchStemVisualizer
          sw={activeSwitch}
          phase={currentPhase}
          onPressDown={onStemDown}
          onPressUp={onStemUp}
        />
      </div>
      <div className="min-w-0 @xl/workspace:col-span-7 @3xl/workspace:col-span-8">
        {complexity === 'simple' ? (
          <SimpleStageCard
            sw={activeSwitch}
            mods={mods}
            onToggleBypass={onToggleBypass}
            onAudition={onAudition}
          />
        ) : (
          <AcousticPhaseRibbon
            sw={activeSwitch}
            currentPhase={currentPhase}
            recentEvents={recentEvents}
            onOpenVisualGuide={onOpenVisualGuide}
          />
        )}
      </div>

      {complexity === 'advanced' && (
        <div className="min-w-0 @xl/workspace:col-span-12">
          <AdvancedLiveSignalPanel sw={activeSwitch} mods={mods} recentEvents={recentEvents} />
        </div>
      )}
    </section>
  );
}
