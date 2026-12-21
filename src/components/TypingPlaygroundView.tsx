import { useCallback, useEffect, useMemo, useState } from 'react';
import { acousticEngine, type KeyRole } from '../audio/acousticEngine';
import { ambientEngine, type AmbientThemeId } from '../audio/ambientEngine';
import { PLAYGROUND_MOD_TASTERS } from '../data/surpriseModPool';
import type { PromptCategory } from '../data/typingDeck';
import type { BaselineId, ModRackState, SwitchProfile } from '../types/switch';
import { BeatmakerMode } from './BeatmakerMode';
import { PlaygroundAmbientBar } from './PlaygroundAmbientBar';
import type { PlaygroundSlotModEntry } from './PlaygroundCompareGrid';
import { PlaygroundHeader, type PlaygroundSubMode } from './PlaygroundHeader';
import { PlaygroundTypingDeck } from './PlaygroundTypingDeck';
import { SwitchleMode } from './SwitchleMode';

interface TypingPlaygroundViewProps {
  switches: SwitchProfile[];
  playgroundIds: string[];
  activeSwitch: SwitchProfile;
  mods: ModRackState;
  baselineId: BaselineId;
  showCostPredictor?: boolean;
  onChangeBaseline: (id: BaselineId) => void;
  onToggleBypass: () => void;
  onSelectSwitch: (id: string, silent?: boolean) => void;
  onUpdatePlaygroundIds: (updater: (prev: string[]) => string[]) => void;
  onChangeMods?: (next: ModRackState) => void;
  onAudition?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
  onKeyDownSound: (role: KeyRole, modsOverride?: ModRackState) => void;
  onKeyUpSound: (role: KeyRole, modsOverride?: ModRackState) => void;
}

export function TypingPlaygroundView({
  switches, playgroundIds, activeSwitch, mods, baselineId, showCostPredictor = false, onChangeBaseline, onToggleBypass,
  onSelectSwitch, onUpdatePlaygroundIds, onChangeMods, onAudition, onTypingBurst, onKeyDownSound, onKeyUpSound,
}: TypingPlaygroundViewProps) {
  const [mode, setMode] = useState<PlaygroundSubMode>('typing');
  const [ambientTheme, setAmbientTheme] = useState<AmbientThemeId>('off');
  const [ambientVolume, setAmbientVolume] = useState(0.55);
  const [category, setCategory] = useState<PromptCategory>('all');
  const [autoTyping, setAutoTyping] = useState(false);
  const [autoTypeWpm, setAutoTypeWpm] = useState(100);
  const [resetSignal, setResetSignal] = useState(0);
  const [stats, setStats] = useState({ wpm: 0, accuracy: 100, keystrokes: 0 });
  const [slotMods, setSlotMods] = useState<Record<string, PlaygroundSlotModEntry>>({});

  const compareSwitches = useMemo(() => {
    const resolved = playgroundIds.map((id) => switches.find((sw) => sw.id === id)).filter((sw): sw is SwitchProfile => Boolean(sw));
    return resolved.length > 0 ? resolved : [activeSwitch];
  }, [playgroundIds, switches, activeSwitch]);

  const effectiveActiveMods = slotMods[activeSwitch.id]?.mods || mods;

  useEffect(() => () => ambientEngine.stop(), []);

  useEffect(() => {
    if (mode === 'switchle' || ambientTheme === 'off') {
      ambientEngine.stop();
      return;
    }
    const ctx = acousticEngine.getAudioContext();
    if (ctx) ambientEngine.start(ctx, ambientTheme, ambientVolume);
  }, [mode, ambientTheme, ambientVolume]);

  useEffect(() => {
    if (mode !== 'typing') setAutoTyping(false);
  }, [mode]);

  const handleStatsChange = useCallback((wpm: number, accuracy: number, keystrokes: number) => {
    setStats({ wpm, accuracy, keystrokes });
  }, []);

  const handleStopAuto = useCallback(() => setAutoTyping(false), []);

  const handleApplySlotMod = useCallback((switchId: string, entry: PlaygroundSlotModEntry) => {
    setSlotMods((prev) => ({ ...prev, [switchId]: entry }));
  }, []);

  const handleClearSlotMod = useCallback((switchId: string) => {
    setSlotMods((prev) => {
      if (!(switchId in prev)) return prev;
      const next = { ...prev };
      delete next[switchId];
      return next;
    });
  }, []);

  const handleSelectSwitch = useCallback(
    (id: string, silent?: boolean) => {
      const sw = switches.find((s) => s.id === id);
      const override = slotMods[id]?.mods;
      if (sw && !silent && override && onAudition) {
        onAudition(sw, override);
        return;
      }
      onSelectSwitch(id, silent);
    },
    [switches, slotMods, onAudition, onSelectSwitch]
  );

  const handleLoadStudioWhisper = () => {
    const whisperMods = PLAYGROUND_MOD_TASTERS.find((p) => p.id === 'taster-whisper')?.mods;
    const silentSw = switches.find((s) => s.type === 'silent') || activeSwitch;
    if (whisperMods && onChangeMods) {
      const nextMods = { ...whisperMods, bypassed: false };
      handleClearSlotMod(silentSw.id);
      onChangeMods(nextMods);
      onUpdatePlaygroundIds((prev) => (prev.includes(silentSw.id) ? prev : [silentSw.id, ...prev].slice(0, 6)));
      onSelectSwitch(silentSw.id, true);
      acousticEngine.playTypingBurst(silentSw, nextMods, silentSw.providers[0]);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <section className="bg-surface border border-line rounded-xl p-3.5 sm:p-5 space-y-4 min-w-0 studio-card">
        <PlaygroundHeader
          mode={mode} onSelectMode={setMode} activeSwitch={activeSwitch} mods={effectiveActiveMods}
          wpm={stats.wpm} accuracy={stats.accuracy} keystrokes={stats.keystrokes}
          autoTyping={autoTyping} autoTypeWpm={autoTypeWpm} category={category}
          onToggleAutoType={() => setAutoTyping((p) => !p)}
          onChangeAutoTypeWpm={setAutoTypeWpm}
          onReset={() => { setAutoTyping(false); setResetSignal((n) => n + 1); }}
          onSelectCategory={setCategory}
        />

        {mode !== 'switchle' && (
          <PlaygroundAmbientBar
            theme={ambientTheme} volume={ambientVolume} activeSwitch={activeSwitch} mods={effectiveActiveMods}
            onSelectTheme={(id) => {
              setAmbientTheme(id);
              if (id === 'off') {
                ambientEngine.stop();
                return;
              }
              const ctx = acousticEngine.getAudioContext();
              if (ctx) ambientEngine.start(ctx, id, ambientVolume);
            }}
            onChangeVolume={(v) => { setAmbientVolume(v); ambientEngine.setVolume(v); }}
            onTestStudioWhisper={onChangeMods ? handleLoadStudioWhisper : undefined}
          />
        )}

        {mode === 'beatmaker' && <BeatmakerMode switches={switches} globalMods={mods} />}

        {mode === 'switchle' && (
          <SwitchleMode
            switches={switches}
            onLoadSwitchInDeck={(id) => {
              onUpdatePlaygroundIds((prev) => (prev.includes(id) ? prev : [id, ...prev].slice(0, 6)));
              onSelectSwitch(id);
              setMode('typing');
            }}
          />
        )}

        {mode === 'typing' && (
          <PlaygroundTypingDeck
            switches={switches} compareSwitches={compareSwitches} activeSwitch={activeSwitch} mods={mods} slotMods={slotMods}
            baselineId={baselineId} showCostPredictor={showCostPredictor} category={category}
            autoTyping={autoTyping} autoTypeWpm={autoTypeWpm}
            resetSignal={resetSignal} onChangeBaseline={onChangeBaseline} onToggleBypass={onToggleBypass}
            onSelectSwitch={handleSelectSwitch} onUpdatePlaygroundIds={onUpdatePlaygroundIds} onChangeMods={onChangeMods}
            onApplySlotMod={handleApplySlotMod} onClearSlotMod={handleClearSlotMod}
            onAudition={onAudition} onTypingBurst={onTypingBurst} onKeyDownSound={onKeyDownSound}
            onKeyUpSound={onKeyUpSound} onStatsChange={handleStatsChange} onStopAuto={handleStopAuto}
          />
        )}
      </section>
    </div>
  );
}
