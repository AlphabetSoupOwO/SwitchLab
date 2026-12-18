import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { KeyRole } from '../audio/acousticEngine';
import { getPassagesByCategory, getRoleForCode, type PromptCategory } from '../data/typingDeck';
import { useAutoTypeDemo } from '../hooks/useAutoTypeDemo';
import type { BaselineId, ModRackState, SwitchProfile } from '../types/switch';
import { pickRandomSwitches } from '../utils/surpriseRecipes';
import { BaselineDeltaStrip } from './BaselineDeltaStrip';
import type { PlaygroundSlotModEntry } from './PlaygroundCompareGrid';
import { PlaygroundSwitchBar } from './PlaygroundSwitchBar';
import { PlaygroundTelemetryStrip } from './PlaygroundTelemetryStrip';
import { TypingKeyDeck } from './TypingKeyDeck';
import { TypingPromptBox } from './TypingPromptBox';

interface PlaygroundTypingDeckProps {
  switches: SwitchProfile[];
  compareSwitches: SwitchProfile[];
  activeSwitch: SwitchProfile;
  mods: ModRackState;
  slotMods: Record<string, PlaygroundSlotModEntry>;
  baselineId: BaselineId;
  showCostPredictor?: boolean;
  category: PromptCategory;
  autoTyping: boolean;
  autoTypeWpm: number;
  resetSignal: number;
  onChangeBaseline: (id: BaselineId) => void;
  onToggleBypass: () => void;
  onSelectSwitch: (id: string, silent?: boolean) => void;
  onUpdatePlaygroundIds: (updater: (prev: string[]) => string[]) => void;
  onChangeMods?: (next: ModRackState) => void;
  onApplySlotMod: (switchId: string, entry: PlaygroundSlotModEntry) => void;
  onClearSlotMod: (switchId: string) => void;
  onAudition?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, modsOverride?: ModRackState) => void;
  onKeyDownSound: (role: KeyRole, modsOverride?: ModRackState) => void;
  onKeyUpSound: (role: KeyRole, modsOverride?: ModRackState) => void;
  onStatsChange: (wpm: number, accuracy: number, keystrokes: number) => void;
  onStopAuto: () => void;
}

export function PlaygroundTypingDeck({
  switches, compareSwitches, activeSwitch, mods, slotMods, baselineId, showCostPredictor = false,
  category, autoTyping, autoTypeWpm, resetSignal,
  onChangeBaseline, onToggleBypass, onSelectSwitch, onUpdatePlaygroundIds, onChangeMods,
  onApplySlotMod, onClearSlotMod, onAudition, onTypingBurst, onKeyDownSound, onKeyUpSound, onStatsChange, onStopAuto,
}: PlaygroundTypingDeckProps) {
  const [promptIdx, setPromptIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());
  const [startTime, setStartTime] = useState<number | null>(null);
  const [keystrokes, setKeystrokes] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const effectiveActiveMods = slotMods[activeSwitch.id]?.mods || mods;
  const passages = useMemo(() => getPassagesByCategory(category), [category]);
  const safePromptIdx = promptIdx % passages.length;
  const currentPassage = passages[safePromptIdx];
  const promptText = currentPassage.text;

  useEffect(() => {
    setPromptIdx(0);
    setTypedText('');
    setPressedCodes(new Set());
    setStartTime(null);
    setKeystrokes(0);
  }, [category, resetSignal]);

  const advancePrompt = useCallback((keepAuto = false) => {
    if (!keepAuto) onStopAuto();
    setTypedText('');
    setPressedCodes(new Set());
    setStartTime(keepAuto ? Date.now() : null);
    if (!keepAuto) setKeystrokes(0);
    setPromptIdx((p) => (p + 1) % passages.length);
  }, [passages.length, onStopAuto]);

  const cycleNextSwitch = useCallback(() => {
    if (compareSwitches.length <= 1) return;
    const curIdx = compareSwitches.findIndex((s) => s.id === activeSwitch.id);
    onSelectSwitch(compareSwitches[(curIdx + 1) % compareSwitches.length].id, true);
  }, [compareSwitches, activeSwitch.id, onSelectSwitch]);

  useEffect(() => {
    const onAltNumber = (e: KeyboardEvent) => {
      if (!e.altKey || e.repeat) return;
      const num = Number(e.key);
      if (num >= 1 && num <= compareSwitches.length) {
        e.preventDefault();
        onSelectSwitch(compareSwitches[num - 1].id, autoTyping);
      }
    };
    window.addEventListener('keydown', onAltNumber);
    return () => window.removeEventListener('keydown', onAltNumber);
  }, [compareSwitches, onSelectSwitch, autoTyping]);

  const wpm = useMemo(() => {
    if (!startTime || typedText.length < 2) return 0;
    return Math.min(220, Math.round((typedText.length / 5) / Math.max(0.02, (Date.now() - startTime) / 60000)));
  }, [startTime, typedText, keystrokes]);

  const accuracy = useMemo(() => {
    if (!typedText.length) return 100;
    let correct = 0;
    for (let i = 0; i < typedText.length; i++) if (typedText[i] === promptText[i]) correct++;
    return Math.round((correct / typedText.length) * 100);
  }, [typedText, promptText]);

  useEffect(() => { onStatsChange(wpm, accuracy, keystrokes); }, [wpm, accuracy, keystrokes, onStatsChange]);

  const [autoCycle, setAutoCycle] = useState(false);
  const handleAutoKeyDown = useCallback((role: KeyRole) => onKeyDownSound(role, effectiveActiveMods), [onKeyDownSound, effectiveActiveMods]);
  const handleAutoKeyUp = useCallback((role: KeyRole) => onKeyUpSound(role, effectiveActiveMods), [onKeyUpSound, effectiveActiveMods]);

  useAutoTypeDemo({
    autoTyping, targetWpm: autoTypeWpm, typedText, promptText, startTime,
    onAdvancePrompt: () => advancePrompt(true), onSentenceBoundary: autoCycle ? cycleNextSwitch : undefined,
    onSetTypedText: setTypedText, onSetStartTime: setStartTime, onSetKeystrokes: setKeystrokes,
    onSetPressedCodes: setPressedCodes, onKeyDownSound: handleAutoKeyDown, onKeyUpSound: handleAutoKeyUp,
  });

  useEffect(() => {
    if (!autoTyping && typedText.length >= promptText.length) {
      const timer = window.setTimeout(() => advancePrompt(false), 900);
      return () => window.clearTimeout(timer);
    }
  }, [autoTyping, typedText, promptText, advancePrompt]);

  const releaseCode = (code: string) =>
    setPressedCodes((prev) => { const next = new Set(prev); next.delete(code); return next; });

  return (
    <>
      <PlaygroundSwitchBar
        switches={switches} compareSwitches={compareSwitches} activeSwitch={activeSwitch} mods={mods} slotMods={slotMods}
        showCostPredictor={showCostPredictor} autoCycle={autoCycle} onToggleAutoCycle={() => setAutoCycle((p) => !p)}
        onSelectSwitch={(id) => onSelectSwitch(id, autoTyping)}
        onAddCompareSwitch={(id) => {
          onUpdatePlaygroundIds((prev) => (prev.includes(id) || prev.length >= 6 ? prev : [...prev, id]));
          onSelectSwitch(id, autoTyping);
        }}
        onSwapCompareSwitch={(replaceId, nextId) => {
          onUpdatePlaygroundIds((prev) => (prev.includes(nextId) ? prev : prev.map((x) => (x === replaceId ? nextId : x))));
          onClearSlotMod(replaceId);
          onSelectSwitch(nextId, autoTyping);
        }}
        onRemoveCompareSwitch={(removeId) => {
          const remaining = compareSwitches.filter((s) => s.id !== removeId);
          onUpdatePlaygroundIds((prev) => prev.filter((x) => x !== removeId));
          onClearSlotMod(removeId);
          if (activeSwitch.id === removeId && remaining[0]) onSelectSwitch(remaining[0].id, true);
        }}
        onRandomMix={(count) => {
          const picked = pickRandomSwitches(switches, count);
          onUpdatePlaygroundIds(() => picked.map((sw) => sw.id));
          if (picked[0]) onSelectSwitch(picked[0].id, autoTyping);
        }}
        onApplyMods={onChangeMods} onApplySlotMod={onApplySlotMod} onClearSlotMod={onClearSlotMod}
        onToggleBypass={onToggleBypass} onAudition={onAudition} onTypingBurst={onTypingBurst}
      />
      <BaselineDeltaStrip
        compact sw={activeSwitch} baselineId={baselineId}
        effectiveWeight={!effectiveActiveMods.bypassed && effectiveActiveMods.springSwapWeight ? effectiveActiveMods.springSwapWeight : undefined}
        onChangeBaseline={onChangeBaseline}
      />

      <details open={showCostPredictor} className="group rounded-lg bg-canvas border border-line px-3 py-2">
        <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-medium text-muted hover:text-ink">
          <span>Acoustic &amp; Cost Telemetry</span>
          <ChevronDown className="w-3.5 h-3.5 group-open:rotate-180 transition-transform" />
        </summary>
        <div className="pt-2">
          <PlaygroundTelemetryStrip sw={activeSwitch} mods={effectiveActiveMods} wpm={wpm} keystrokes={keystrokes} complexity="advanced" showCostPredictor={showCostPredictor} />
        </div>
      </details>

      <TypingPromptBox
        passage={currentPassage} passageIndex={safePromptIdx} passageCount={passages.length}
        typedText={typedText} inputRef={inputRef} onChangeText={setTypedText}
        onNextPassage={() => advancePrompt(autoTyping)}
        onPhysicalKeyDown={(code) => {
          if (!startTime) setStartTime(Date.now());
          setKeystrokes((k) => k + 1);
          setPressedCodes((prev) => new Set(prev).add(code));
          onKeyDownSound(getRoleForCode(code), effectiveActiveMods);
        }}
        onPhysicalKeyUp={(code) => { releaseCode(code); onKeyUpSound(getRoleForCode(code), effectiveActiveMods); }}
      />
      <TypingKeyDeck
        activeSwitchName={activeSwitch.name} pressedCodes={pressedCodes}
        onKeyDownKeycap={(code, role) => { setKeystrokes((c) => c + 1); setPressedCodes((prev) => new Set(prev).add(code)); onKeyDownSound(role, effectiveActiveMods); }}
        onKeyUpKeycap={(code, role) => { releaseCode(code); onKeyUpSound(role, effectiveActiveMods); }}
        onLeaveKeycap={(code) => pressedCodes.has(code) && releaseCode(code)}
      />
    </>
  );
}
