import { useMemo, useState } from 'react';
import { BookmarkPlus, Minus, Plus, Trash2 } from 'lucide-react';
import type {
  BracketAdvancers, BracketCustomConfig, BracketCustomPreset, BracketPodSize, BracketScoringMode,
} from '../../types/bracket';
import type { SwitchProfile } from '../../types/switch';
import { CUSTOM_MAX_POOL, CUSTOM_MIN_POOL, clampPoolSize, planCustomBracket } from '../../utils/bracketCustomPlanner';
import { BracketPinnedSlotsEditor } from './BracketPinnedSlotsEditor';

interface BracketCustomConfigPanelProps {
  config: BracketCustomConfig;
  switches: SwitchProfile[];
  switchMap: Map<string, SwitchProfile>;
  presets: BracketCustomPreset[];
  lockSameProvider?: boolean;
  rejectDspFallback?: boolean;
  showCostPredictor?: boolean;
  onChange: (next: BracketCustomConfig) => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: BracketCustomPreset) => void;
  onDeletePreset: (id: string) => void;
}

const SCORING_OPTIONS: Array<{ id: BracketScoringMode; label: string; desc: string }> = [
  { id: 'single', label: 'Single Pick', desc: 'Instant elimination' },
  { id: 'points', label: 'Points / 30', desc: 'Sound, Feel, Return' },
  { id: 'bo3', label: 'Best of 3', desc: 'First to 2 wins' },
  { id: 'bo5', label: 'Best of 5', desc: 'First to 3 wins' },
];

export function BracketCustomConfigPanel({
  config, switches, switchMap, presets, lockSameProvider = true, rejectDspFallback = false, showCostPredictor = false,
  onChange, onSavePreset, onLoadPreset, onDeletePreset,
}: BracketCustomConfigPanelProps) {
  const [presetName, setPresetName] = useState('');
  const plan = useMemo(() => planCustomBracket(config), [config]);
  const maxAllowed = Math.min(CUSTOM_MAX_POOL, Math.max(CUSTOM_MIN_POOL, switches.length));

  const setPool = (n: number) => onChange({ ...config, poolSize: Math.min(maxAllowed, clampPoolSize(n)) });

  const setRoundRule = (roundIndex: number, podSize: BracketPodSize, advancers: BracketAdvancers) => {
    const safeAdv: BracketAdvancers = podSize <= 2 ? 1 : advancers;
    onChange({
      ...config,
      roundRules: { ...config.roundRules, [roundIndex]: { podSize, advancers: safeAdv } },
    });
  };

  const handleSave = () => {
    onSavePreset(presetName || `Custom ${config.poolSize}-Switch`);
    setPresetName('');
  };

  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-canvas border border-line space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-line-soft">
        <div className="space-y-0.5">
          <div className="text-xs font-bold text-ink">Custom Shootout Configuration</div>
          <div className="text-[11px] font-mono text-amber-accent tabular-nums">
            {plan.rounds.length} rounds · {plan.totalMatches} matches · {plan.totalByes} {plan.totalByes === 1 ? 'bye' : 'byes'}
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          <span>Pool:</span>
          <button
            type="button"
            aria-label="Decrease switch count"
            onClick={() => setPool(config.poolSize - 1)}
            className="w-7 h-7 rounded-md border border-line bg-surface flex items-center justify-center hover:border-amber-accent"
          >
            <Minus className="w-3 h-3" />
          </button>
          <input
            type="number"
            min={CUSTOM_MIN_POOL}
            max={maxAllowed}
            value={config.poolSize}
            onChange={(e) => setPool(Number(e.target.value))}
            aria-label="Custom switch count"
            className="w-14 px-2 py-1 text-center text-xs font-mono font-semibold rounded-md border border-line bg-surface text-ink tabular-nums"
          />
          <button
            type="button"
            aria-label="Increase switch count"
            onClick={() => setPool(config.poolSize + 1)}
            className="w-7 h-7 rounded-md border border-line bg-surface flex items-center justify-center hover:border-amber-accent"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-ink-2">Scoring Format</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SCORING_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...config, scoringMode: opt.id })}
              className={`p-2 rounded-lg border text-left transition-colors ${
                config.scoringMode === opt.id
                  ? 'border-amber-mid bg-amber-soft text-amber-tint'
                  : 'border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              <div className="text-xs font-semibold leading-tight">{opt.label}</div>
              <div className="text-[10px] opacity-80 mt-0.5 leading-tight">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-ink-2">Round Format &amp; Multi-Switch Pods</span>
          <div className="flex items-center gap-1 text-[10px] text-muted">
            <span>Default:</span>
            {([2, 3, 4] as BracketPodSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChange({ ...config, defaultPodSize: sz, roundRules: {} })}
                className={`px-2 py-0.5 rounded border font-mono ${
                  config.defaultPodSize === sz
                    ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                    : 'border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                {sz}-way
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          {plan.rounds.map((rd) => {
            const rule = config.roundRules[rd.roundIndex] || { podSize: rd.podSize, advancers: rd.advancersPerPod };
            const isFinal = rd.roundIndex === plan.rounds.length - 1;
            return (
              <div
                key={rd.roundIndex}
                className="px-2.5 py-2 rounded-lg bg-surface border border-line-soft flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-ink">{rd.label}</span>
                  <span className="text-muted font-mono ml-2">
                    {rd.entrantsCount} in · {rd.matchSizes.length} {rd.matchSizes.length === 1 ? 'match' : 'matches'}
                    {rd.byeCount > 0 ? ` · ${rd.byeCount} bye` : ''}
                    {rd.preSeededCount > 0 ? ` · ${rd.preSeededCount} pre-seed` : ''}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={rule.podSize}
                    onChange={(e) => setRoundRule(rd.roundIndex, Number(e.target.value) as BracketPodSize, rule.advancers)}
                    aria-label={`${rd.label} pod size`}
                    className="px-2 py-1 rounded border border-line bg-canvas text-ink text-[11px] font-mono"
                  >
                    <option value={2}>2-way</option>
                    <option value={3}>3-way pod</option>
                    <option value={4}>4-way pod</option>
                  </select>
                  {!isFinal && rule.podSize >= 3 && (
                    <select
                      value={rule.advancers}
                      onChange={(e) => setRoundRule(rd.roundIndex, rule.podSize, Number(e.target.value) as BracketAdvancers)}
                      aria-label={`${rd.label} advancers`}
                      className="px-2 py-1 rounded border border-line bg-canvas text-ink text-[11px] font-mono"
                    >
                      <option value={1}>Top 1</option>
                      <option value={2}>Top 2</option>
                    </select>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <BracketPinnedSlotsEditor
        switches={switches}
        switchMap={switchMap}
        rounds={plan.rounds}
        pinnedSlots={config.pinnedSlots}
        lockSameProvider={lockSameProvider}
        rejectDspFallback={rejectDspFallback}
        showCostPredictor={showCostPredictor}
        onChange={(pinnedSlots) => onChange({ ...config, pinnedSlots })}
      />

      <div className="pt-2 border-t border-line-soft space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <input
            type="text"
            value={presetName}
            maxLength={48}
            placeholder="Preset name (saved in browser local storage)..."
            onChange={(e) => setPresetName(e.target.value)}
            className="flex-1 min-w-0 px-2.5 py-1.5 text-base sm:text-xs rounded-lg border border-line bg-surface text-ink placeholder:text-subtle"
          />
          <button
            type="button"
            onClick={handleSave}
            className="px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save Preset
          </button>
        </div>

        {presets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="inline-flex items-center rounded-md border border-line bg-surface overflow-hidden text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => onLoadPreset(preset)}
                  className="px-2.5 py-1 text-ink-2 hover:text-amber-tint hover:bg-amber-soft/50 transition-colors"
                >
                  {preset.name}
                  <span className="text-subtle font-mono ml-1">({preset.config.poolSize})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePreset(preset.id)}
                  aria-label={`Delete preset ${preset.name}`}
                  className="px-1.5 py-1 border-l border-line-soft text-subtle hover:text-rose-300"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
