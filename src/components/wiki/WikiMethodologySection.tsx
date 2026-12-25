import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { WikiLocalPrivacyPanel } from './WikiLocalPrivacyPanel';
import { WikiPipelineDedupePanel, WikiPhysicsAudioPanel } from './WikiMethodologyCards';
import { WikiProvenanceLegend } from './WikiProvenanceLegend';
import { WikiPredictionsQuizPanel, WikiRatingsPanel } from './WikiRatingsPredictionsPanels';
import { WikiQuarantinePanel } from './WikiQuarantinePanel';

type MethodologyFilter = 'all' | 'provenance' | 'pipeline' | 'quarantine' | 'physics' | 'ratings' | 'predictions' | 'privacy';

const FILTER_OPTIONS: Array<{ id: MethodologyFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'provenance', label: 'Provenance' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'quarantine', label: 'Quarantine' },
  { id: 'physics', label: 'Physics & Audio' },
  { id: 'ratings', label: 'Ratings' },
  { id: 'predictions', label: 'Predictions & Quiz' },
  { id: 'privacy', label: 'Local & Legal' },
];

export function WikiMethodologySection() {
  const [filter, setFilter] = useState<MethodologyFilter>('all');

  return (
    <section id="wiki-data-math" className="space-y-4 scroll-mt-20">
      <div className="space-y-3">
        <div className="space-y-1 max-w-3xl">
          <div className="text-[11px] font-medium text-amber-accent flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            <span>Open Methodology · Deterministic Math</span>
          </div>
          <h2 className="text-xl font-bold text-ink">09. How SwitchLab Handles Data, Math &amp; Ratings</h2>
          <p className="text-sm text-muted">
            Exactly what happens to public switch records from ingestion and deduplication to physics calculus, FFT audio analysis, ratings, predictions, cost tiers, and quiz matching.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter methodology topics"
          className="flex flex-wrap gap-1.5"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-amber-soft border-amber-mid text-amber-tint'
                    : 'bg-surface border-line text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {(filter === 'all' || filter === 'provenance') && <WikiProvenanceLegend />}
      {(filter === 'all' || filter === 'pipeline') && <WikiPipelineDedupePanel />}
      {(filter === 'all' || filter === 'quarantine') && <WikiQuarantinePanel />}
      {(filter === 'all' || filter === 'physics') && <WikiPhysicsAudioPanel />}
      {(filter === 'all' || filter === 'ratings') && <WikiRatingsPanel />}
      {(filter === 'all' || filter === 'predictions') && <WikiPredictionsQuizPanel />}
      {(filter === 'all' || filter === 'privacy') && <WikiLocalPrivacyPanel />}
    </section>
  );
}
