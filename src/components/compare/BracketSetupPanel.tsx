import { useMemo, useState } from 'react';
import { EyeOff, Filter, Lock, Play, Shuffle, Sliders, SlidersHorizontal, UserCheck } from 'lucide-react';
import type {
  BracketCustomConfig, BracketCustomPreset, BracketModPolicy, BracketSeedMode, BracketSize,
} from '../../types/bracket';
import type { SoundProfile, SwitchProfile, SwitchType } from '../../types/switch';
import { createDefaultCustomConfig, planCustomBracket } from '../../utils/bracketCustomPlanner';
import { getFilteredSeedPool, selectBracketSwitches } from '../../utils/bracketEngine';
import { addBracketPreset, deleteBracketPreset, loadBracketPresets } from '../../utils/bracketPresets';
import { resolveSameSourceHierarchy } from '../../utils/compareSourceHierarchy';
import { SwitchPickerModal } from '../picker/SwitchPickerModal';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { BracketCustomConfigPanel } from './BracketCustomConfigPanel';

const PRESET_SIZES = [4, 8, 16] as const;
const TYPES: Array<SwitchType | 'all'> = ['all', 'linear', 'tactile', 'clicky', 'silent'];
const SOUNDS: Array<SoundProfile | 'all'> = ['all', 'thock', 'clack', 'marbly', 'creamy', 'crisp', 'muted'];

interface BracketSetupPanelProps {
  switches: SwitchProfile[];
  lockSameProvider: boolean;
  rejectDspFallback?: boolean;
  showCostPredictor?: boolean;
  onStart: (opts: {
    size: BracketSize;
    seedMode: BracketSeedMode;
    filterType: SwitchType | 'all';
    filterSound: SoundProfile | 'all';
    blindMode: boolean;
    modPolicy: BracketModPolicy;
    switchIds: string[];
    customConfig?: BracketCustomConfig;
  }) => void;
}

export function BracketSetupPanel({
  switches, lockSameProvider, rejectDspFallback = false, showCostPredictor = false, onStart,
}: BracketSetupPanelProps) {
  const [isCustom, setIsCustom] = useState(false);
  const [standardSize, setStandardSize] = useState<4 | 8 | 16>(8);
  const [customConfig, setCustomConfig] = useState<BracketCustomConfig>(() => createDefaultCustomConfig(10));
  const [presets, setPresets] = useState<BracketCustomPreset[]>(() => loadBracketPresets());
  const [seedMode, setSeedMode] = useState<BracketSeedMode>('random');
  const [filterType, setFilterType] = useState<SwitchType | 'all'>('all');
  const [filterSound, setFilterSound] = useState<SoundProfile | 'all'>('all');
  const [blindMode, setBlindMode] = useState(true);
  const [modPolicy, setModPolicy] = useState<BracketModPolicy>('locked');
  const [manualIds, setManualIds] = useState<string[]>([]);
  const [pickerSlotIdx, setPickerSlotIdx] = useState<number | null>(null);

  const effectiveSize = isCustom ? customConfig.poolSize : standardSize;
  const switchMap = useMemo(() => new Map(switches.map((s) => [s.id, s])), [switches]);
  const customPlan = useMemo(() => (isCustom ? planCustomBracket(customConfig) : null), [isCustom, customConfig]);
  const filterPoolCount = useMemo(
    () => getFilteredSeedPool(switches, filterType, filterSound).length,
    [switches, filterType, filterSound]
  );

  const normalizedManualIds = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < effectiveSize; i++) out.push(manualIds[i] || '');
    return out;
  }, [manualIds, effectiveSize]);

  const filledManualCount = normalizedManualIds.filter(Boolean).length;
  const manualSourcePlan = useMemo(() => {
    if (seedMode !== 'manual') return null;
    const list = normalizedManualIds.map((id) => switchMap.get(id)).filter((s): s is SwitchProfile => Boolean(s));
    return list.length >= 2 ? resolveSameSourceHierarchy(list, rejectDspFallback) : null;
  }, [seedMode, normalizedManualIds, switchMap, rejectDspFallback]);
  const canStart = switches.length >= 2 && (seedMode !== 'manual' || filledManualCount === effectiveSize);

  const handleAutoFillManual = () => {
    const pinnedIds = isCustom ? customConfig.pinnedSlots.map((p) => p.switchId).filter((id) => switchMap.has(id)) : [];
    const remaining = Math.max(0, effectiveSize - pinnedIds.length);
    const picked = selectBracketSwitches(switches, remaining, 'random', 'all', 'all', lockSameProvider, pinnedIds);
    setManualIds([...pinnedIds, ...picked.map((s) => s.id)].slice(0, effectiveSize));
  };

  const handleStart = () => {
    const pinnedIds = isCustom
      ? Array.from(new Set(customConfig.pinnedSlots.map((p) => p.switchId).filter((id) => switchMap.has(id))))
      : [];
    let chosenIds: string[];
    if (seedMode === 'manual') {
      chosenIds = normalizedManualIds.slice(0, effectiveSize);
      for (const pid of pinnedIds) {
        if (!chosenIds.includes(pid)) {
          const replaceIdx = chosenIds.findIndex((id) => !pinnedIds.includes(id));
          if (replaceIdx >= 0) chosenIds[replaceIdx] = pid;
        }
      }
    } else {
      const needRandom = Math.max(0, effectiveSize - pinnedIds.length);
      const picked = selectBracketSwitches(switches, needRandom, seedMode, filterType, filterSound, lockSameProvider, pinnedIds);
      chosenIds = [...pinnedIds, ...picked.map((s) => s.id)].slice(0, effectiveSize);
    }
    if (chosenIds.filter(Boolean).length < Math.min(effectiveSize, switches.length)) return;
    onStart({
      size: effectiveSize, seedMode, filterType, filterSound, blindMode, modPolicy, switchIds: chosenIds,
      customConfig: isCustom ? customConfig : undefined,
    });
  };

  const handleSavePreset = (name: string) => {
    setPresets((prev) => addBracketPreset(prev, {
      name, seedMode, filterType, filterSound, blindMode, modPolicy, config: customConfig,
    }));
  };

  const handleLoadPreset = (preset: BracketCustomPreset) => {
    setIsCustom(true);
    setCustomConfig(preset.config);
    setSeedMode(preset.seedMode);
    setFilterType(preset.filterType);
    setFilterSound(preset.filterSound);
    setBlindMode(preset.blindMode);
    setModPolicy(preset.modPolicy);
  };

  return (
    <section className="bg-surface border border-line rounded-xl p-4 sm:p-6 space-y-5 studio-card">
      <div className="space-y-1">
        <h2 className="text-base sm:text-lg font-bold text-ink">Set Up Elimination Shootout</h2>
        <p className="text-xs text-muted">
          Pit 4, 8, 16, or a custom pool of switches with auto-byes, multi-switch pods, pinned slots, and optional scoring. Stored locally—zero backend required.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-ink-2">Bracket Size</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRESET_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setIsCustom(false); setStandardSize(s); }}
                className={`py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  !isCustom && standardSize === s
                    ? 'bg-amber-soft border-amber-mid text-amber-tint'
                    : 'bg-canvas border-line text-muted hover:text-ink'
                }`}
              >
                {s} Switches
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsCustom(true)}
              className={`py-2.5 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                isCustom
                  ? 'bg-amber-soft border-amber-mid text-amber-tint'
                  : 'bg-canvas border-line text-muted hover:text-ink'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              Custom
            </button>
          </div>
          <p className="text-[11px] text-muted">
            {isCustom && customPlan
              ? `${customPlan.poolSize} switches · ${customPlan.rounds.length} rounds · ${customPlan.totalMatches} matches · ${customPlan.totalByes} ${customPlan.totalByes === 1 ? 'bye' : 'byes'}`
              : standardSize === 4
                ? '2 rounds · 3 matches'
                : standardSize === 8
                  ? '3 rounds · 7 matches'
                  : '4 rounds · 15 matches'}
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-ink-2">Contender Seeding</div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'random', label: 'Random Mix', Icon: Shuffle },
              { id: 'filter', label: 'By Filter', Icon: Filter },
              { id: 'manual', label: 'Manual', Icon: UserCheck },
            ] as const).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSeedMode(id)}
                className={`py-2.5 px-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  seedMode === id
                    ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold'
                    : 'bg-canvas border-line text-muted hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isCustom && (
        <BracketCustomConfigPanel
          config={customConfig}
          switches={switches}
          switchMap={switchMap}
          presets={presets}
          lockSameProvider={lockSameProvider}
          rejectDspFallback={rejectDspFallback}
          showCostPredictor={showCostPredictor}
          onChange={setCustomConfig}
          onSavePreset={handleSavePreset}
          onLoadPreset={handleLoadPreset}
          onDeletePreset={(id) => setPresets((prev) => deleteBracketPreset(prev, id))}
        />
      )}

      {seedMode === 'filter' && (
        <div className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">Filter Pool</span>
            <span className="text-[11px] font-mono text-amber-accent">
              {filterPoolCount} matching {filterPoolCount < effectiveSize ? '(will top up from catalog)' : 'switches'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-[11px] text-muted">
              <span>Switch Type</span>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as SwitchType | 'all')}
                className="w-full px-2.5 py-2 text-base sm:text-xs rounded-lg border border-line bg-surface text-ink capitalize"
              >
                {TYPES.map((t) => <option key={t} value={t}>{t === 'all' ? 'All Types' : t}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-[11px] text-muted">
              <span>Sound Profile</span>
              <select
                value={filterSound}
                onChange={(e) => setFilterSound(e.target.value as SoundProfile | 'all')}
                className="w-full px-2.5 py-2 text-base sm:text-xs rounded-lg border border-line bg-surface text-ink capitalize"
              >
                {SOUNDS.map((sp) => <option key={sp} value={sp}>{sp === 'all' ? 'All Sound Profiles' : sp}</option>)}
              </select>
            </label>
          </div>
        </div>
      )}

      {seedMode === 'manual' && (
        <div className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">Manual Seeds ({filledManualCount}/{effectiveSize})</span>
            <button
              type="button"
              onClick={handleAutoFillManual}
              className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:opacity-90 flex items-center gap-1"
            >
              <Shuffle className="w-3 h-3" /> Auto-Fill {effectiveSize}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {normalizedManualIds.map((swId, idx) => {
              const sw = swId ? switchMap.get(swId) : undefined;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPickerSlotIdx(idx)}
                  className="p-2.5 rounded-lg border border-line bg-surface hover:border-amber-accent text-left flex items-center gap-2 min-w-0 transition-colors"
                >
                  <span className="text-[11px] font-mono text-amber-accent shrink-0">#{idx + 1}</span>
                  {sw ? (
                    <>
                      <SwitchGlyph sw={sw} size={24} />
                      <span className="text-xs font-medium text-ink truncate">{sw.name}</span>
                    </>
                  ) : (
                    <span className="text-xs text-subtle">Select switch...</span>
                  )}
                </button>
              );
            })}
          </div>
          {manualSourcePlan && manualSourcePlan.mode !== 'common-scraped' && (
            <div className="pt-1.5 border-t border-line-soft flex flex-wrap items-center gap-1.5 text-[11px] text-subtle">
              <ProvenanceBadge
                kind={manualSourcePlan.mode === 'dsp-fallback' ? 'modeled' : 'mixed'}
                label={manualSourcePlan.mode === 'dsp-fallback' ? 'DSP fallback' : 'Mixed source'}
                title={
                  manualSourcePlan.mode === 'mixed' && manualSourcePlan.reason === 'dsp-rejected'
                    ? 'DSP fallback is rejected and manual contenders lack a shared scraped mic rig. Affected matchups will compare different rigs.'
                    : 'Manual contenders do not share a common scraped mic rig. Same Source mode will fall back to SwitchLab Physical DSP.'
                }
              />
              <span>
                {manualSourcePlan.mode === 'dsp-fallback'
                  ? lockSameProvider
                    ? 'Selected switches lack a shared scraped rig — Same Source mode uses SwitchLab Physical DSP.'
                    : 'Selected switches lack a shared scraped rig — Any Source may compare mixed rigs or DSP fallback.'
                  : manualSourcePlan.reason === 'dsp-rejected'
                    ? 'DSP fallback is rejected — selected contenders span different mic/board rigs.'
                    : 'Selected switches span different recording rigs unless SwitchLab DSP is used.'}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-line-soft">
        <button
          type="button"
          aria-pressed={blindMode}
          onClick={() => setBlindMode((v) => !v)}
          className={`p-3 rounded-lg border text-left flex items-start gap-2.5 transition-colors ${
            blindMode ? 'border-amber-mid bg-amber-soft/60' : 'border-line bg-canvas hover:border-line-strong'
          }`}
        >
          <EyeOff className={`w-4 h-4 shrink-0 mt-0.5 ${blindMode ? 'text-amber-tint' : 'text-muted'}`} />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-ink">Blind Matchup: {blindMode ? 'On' : 'Off'}</div>
            <p className="text-[11px] text-muted leading-snug">Hides names, tiers &amp; dBA until each match is picked or revealed.</p>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={modPolicy === 'per-contender'}
          onClick={() => setModPolicy((p) => (p === 'locked' ? 'per-contender' : 'locked'))}
          className={`p-3 rounded-lg border text-left flex items-start gap-2.5 transition-colors ${
            modPolicy === 'per-contender' ? 'border-amber-mid bg-amber-soft/60' : 'border-line bg-canvas hover:border-line-strong'
          }`}
        >
          {modPolicy === 'locked'
            ? <Lock className="w-4 h-4 shrink-0 mt-0.5 text-muted" />
            : <Sliders className="w-4 h-4 shrink-0 mt-0.5 text-amber-tint" />}
          <div className="min-w-0">
            <div className="text-xs font-semibold text-ink">
              Mods: {modPolicy === 'locked' ? 'Locked Global Rack' : 'Per-Contender Tuning'}
            </div>
            <p className="text-[11px] text-muted leading-snug">
              {modPolicy === 'locked' ? 'Every contender uses identical mods for fairness.' : 'Unlock the Tune popup on each switch.'}
            </p>
          </div>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-muted">
          Hotkeys during shootout: <span className="font-mono text-ink">1–4</span> audition &amp; focus · <span className="font-mono text-ink">Enter / Space</span> advance
        </p>
        <button
          type="button"
          disabled={!canStart}
          onClick={handleStart}
          className="w-full sm:w-auto px-5 py-2.5 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover disabled:opacity-45 flex items-center justify-center gap-1.5 transition-colors"
        >
          <Play className="w-3.5 h-3.5" fill="currentColor" />
          Start {effectiveSize}-Switch {isCustom ? 'Custom ' : ''}Shootout
        </button>
      </div>

      <SwitchPickerModal
        open={pickerSlotIdx !== null}
        title={pickerSlotIdx !== null ? `Select Contender #${pickerSlotIdx + 1}` : 'Select Contender'}
        subtitle="Pick any switch from the catalog to seed into this bracket slot."
        switches={switches}
        selectedSwitchId={pickerSlotIdx !== null ? normalizedManualIds[pickerSlotIdx] || '' : ''}
        showCostPredictor={showCostPredictor}
        onSelect={(swId) => {
          if (pickerSlotIdx === null) return;
          setManualIds((prev) => {
            const next = [...normalizedManualIds];
            next[pickerSlotIdx] = swId;
            return next;
          });
        }}
        onClose={() => setPickerSlotIdx(null)}
      />
    </section>
  );
}
