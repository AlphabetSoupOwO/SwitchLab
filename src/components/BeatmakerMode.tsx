import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dices, Disc3 } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import {
  BEATMAKER_ACCENTS, BEATMAKER_FLAVORS, BEATMAKER_KITS, MAX_BEATMAKER_STEPS, STARTER_GROOVES,
  createEmptyPattern, duplicateBarInPattern, resizePattern, resolveKitPads, type BeatmakerPadConfig,
} from '../data/beatmakerKits';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { pickRandomSwitches } from '../utils/surpriseRecipes';
import { BeatmakerPadCard } from './BeatmakerPadCard';
import { BeatmakerSequencer } from './BeatmakerSequencer';
import { SwitchPickerModal } from './picker/SwitchPickerModal';

interface BeatmakerModeProps {
  switches: SwitchProfile[];
  globalMods: ModRackState;
}

export function BeatmakerMode({ switches, globalMods }: BeatmakerModeProps) {
  const [kitId, setKitId] = useState(BEATMAKER_KITS[0].id);
  const [pads, setPads] = useState<BeatmakerPadConfig[]>(() => resolveKitPads(BEATMAKER_KITS[0], switches));
  const [padCount, setPadCount] = useState<4 | 5 | 6>(6);
  const [flashingSlots, setFlashingSlots] = useState<Set<number>>(new Set());
  const [swapSlot, setSwapSlot] = useState<number | null>(null);
  const [grooveId, setGrooveId] = useState(STARTER_GROOVES[0].id);
  const [bpm, setBpm] = useState(STARTER_GROOVES[0].bpm);
  const [stepCount, setStepCount] = useState(STARTER_GROOVES[0].steps[0]?.length || 16);
  const [playingSeq, setPlayingSeq] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [pattern, setPattern] = useState<number[][]>(() => STARTER_GROOVES[0].steps.map((r) => [...r]));

  const patternRef = useRef(pattern);
  patternRef.current = pattern;
  const stepCountRef = useRef(stepCount);
  stepCountRef.current = stepCount;
  const stepIndexRef = useRef(-1);
  const flashTimersRef = useRef<number[]>([]);

  const visiblePads = useMemo(() => pads.slice(0, padCount), [pads, padCount]);
  const getPadSwitch = useCallback((pad: BeatmakerPadConfig) => switches.find((s) => s.id === pad.switchId) || switches[0], [switches]);
  const getPadMods = useCallback(
    (flavorId: string) => BEATMAKER_FLAVORS.find((f) => f.id === flavorId)?.mods || globalMods || DEFAULT_MOD_RACK,
    [globalMods]
  );

  const triggerPad = useCallback(
    (slot: number) => {
      const pad = visiblePads.find((p) => p.slot === slot);
      if (!pad) return;
      acousticEngine.triggerPadHit(getPadSwitch(pad), getPadMods(pad.flavorId), pad.keyRole, pad.pitchOffset, pad.gainBoost);
      setFlashingSlots((prev) => new Set(prev).add(slot));
      const t = window.setTimeout(() => {
        setFlashingSlots((prev) => { const n = new Set(prev); n.delete(slot); return n; });
      }, 130);
      flashTimersRef.current.push(t);
    },
    [visiblePads, getPadSwitch, getPadMods]
  );

  const fireStepRef = useRef((step: number) => {
    void step;
  });
  fireStepRef.current = (step: number) => {
    visiblePads.forEach((pad, idx) => {
      if (patternRef.current[idx]?.[step]) triggerPad(pad.slot);
    });
  };

  useEffect(() => () => flashTimersRef.current.forEach((id) => window.clearTimeout(id)), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const num = Number(e.key);
      if (num >= 1 && num <= padCount) { e.preventDefault(); triggerPad(num); }
      else if (e.code === 'Space') { e.preventDefault(); setPlayingSeq((p) => !p); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [padCount, triggerPad]);

  useEffect(() => {
    if (!playingSeq) { stepIndexRef.current = -1; setCurrentStep(-1); return; }
    const stepMs = Math.round((60 / bpm / 4) * 1000);
    if (stepIndexRef.current < 0 || stepIndexRef.current >= stepCountRef.current) {
      stepIndexRef.current = 0;
      setCurrentStep(0);
      fireStepRef.current(0);
    }
    const id = window.setInterval(() => {
      const next = (stepIndexRef.current + 1) % stepCountRef.current;
      stepIndexRef.current = next;
      setCurrentStep(next);
      fireStepRef.current(next);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [playingSeq, bpm]);

  const applyKit = (nextKitId: string) => {
    const kit = BEATMAKER_KITS.find((k) => k.id === nextKitId) || BEATMAKER_KITS[0];
    setKitId(kit.id);
    setPadCount(kit.padCount);
    setPads(resolveKitPads(kit, switches));
  };

  const randomizePads = () => {
    const picked = pickRandomSwitches(switches, 6);
    setPads((prev) =>
      Array.from({ length: 6 }, (_, i) => ({
        ...(prev[i] || {
          slot: i + 1, label: `Pad ${i + 1}`, drumRole: `Voice ${i + 1}`,
          keyRole: i === 0 ? 'space' : i % 2 === 1 ? 'alpha' : 'modifier',
          pitchOffset: i === 0 ? 0.78 : 1.0, gainBoost: 1.05, accentHex: BEATMAKER_ACCENTS[i],
        }),
        switchId: (picked[i] || switches[0]).id,
        flavorId: BEATMAKER_FLAVORS[Math.floor(Math.random() * BEATMAKER_FLAVORS.length)].id,
      }))
    );
  };

  const handleResizeSteps = (nextSteps: number) => {
    const clamped = Math.max(16, Math.min(MAX_BEATMAKER_STEPS, nextSteps));
    setStepCount(clamped);
    setPattern((prev) => resizePattern(prev, clamped));
  };

  const handleDuplicateBar = (sourceBar: number) => {
    const neededSteps = Math.min(MAX_BEATMAKER_STEPS, Math.max(stepCount, (sourceBar + 2) * 16));
    const targetBar = Math.min(Math.ceil(neededSteps / 16) - 1, sourceBar + 1);
    setStepCount(neededSteps);
    setPattern((prev) => duplicateBarInPattern(resizePattern(prev, neededSteps), sourceBar, targetBar));
  };

  const swapPad = swapSlot ? pads.find((p) => p.slot === swapSlot) : undefined;
  const activeKit = BEATMAKER_KITS.find((k) => k.id === kitId);

  const padGridClass =
    padCount === 4
      ? 'grid-cols-1 @lg/workspace:grid-cols-2'
      : 'grid-cols-1 @lg/workspace:grid-cols-2 @3xl/workspace:grid-cols-3';

  return (
    <div className="space-y-4 min-w-0 max-w-full">
      <div className="p-3.5 rounded-md bg-canvas border border-line flex flex-col @5xl/workspace:flex-row @5xl/workspace:items-center justify-between gap-3 min-w-0 max-w-full">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
          <Disc3 className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-ink break-words">Keyboard Soundboard · Finger-Drum with Keys 1–{padCount}</div>
            <p className="text-[11px] text-muted break-words">{activeKit?.description || 'Press number keys 1–6 or tap pads (Space toggles groove).'}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full @5xl/workspace:w-auto min-w-0 max-w-full">
          <select
            aria-label="Select beatmaker kit"
            value={kitId}
            onChange={(e) => applyKit(e.target.value)}
            className="w-full sm:w-auto max-w-full min-w-0 px-2.5 h-9 sm:h-8 text-base sm:text-xs rounded border border-line-strong bg-surface text-ink truncate"
          >
            {BEATMAKER_KITS.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </select>
          <div className="flex items-center rounded border border-line bg-surface p-0.5 text-xs font-mono h-9 sm:h-8 min-w-0 max-w-full">
            {([4, 5, 6] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setPadCount(cnt)}
                className={`px-2.5 h-full rounded whitespace-nowrap flex items-center ${
                  padCount === cnt ? 'bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] font-semibold' : 'text-muted hover:text-ink'
                }`}
              >
                {cnt} Pads
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={randomizePads}
            className="px-3 h-9 sm:h-8 text-xs font-semibold rounded border border-[#0E7490]/50 dark:border-[#06B6D4]/55 bg-cyan-soft text-cyan-tint hover:opacity-85 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Dices className="w-3.5 h-3.5 text-cyan-accent shrink-0" /> Randomize Kit
          </button>
        </div>
      </div>

      <div className={`grid ${padGridClass} gap-3`}>
        {visiblePads.map((pad) => (
          <BeatmakerPadCard
            key={pad.slot} pad={pad} sw={getPadSwitch(pad)} isFlashing={flashingSlots.has(pad.slot)}
            onTrigger={() => triggerPad(pad.slot)}
            onChangeFlavor={(flavorId) => setPads((prev) => prev.map((p) => (p.slot === pad.slot ? { ...p, flavorId } : p)))}
            onChangeRole={(keyRole) => setPads((prev) => prev.map((p) => (p.slot === pad.slot ? { ...p, keyRole } : p)))}
            onOpenSwap={() => setSwapSlot(pad.slot)}
          />
        ))}
      </div>

      <BeatmakerSequencer
        visiblePads={visiblePads} pattern={pattern} stepCount={stepCount} grooveId={grooveId}
        bpm={bpm} playingSeq={playingSeq} currentStep={currentStep}
        onTogglePlay={() => setPlayingSeq((p) => !p)}
        onSelectGroove={(id) => {
          const g = STARTER_GROOVES.find((gr) => gr.id === id);
          if (g) {
            setGrooveId(g.id);
            setBpm(g.bpm);
            setStepCount(g.steps[0]?.length || 16);
            setPattern(g.steps.map((r) => [...r]));
          }
        }}
        onResizeSteps={handleResizeSteps}
        onDuplicateBar={handleDuplicateBar}
        onClear={() => setPattern(createEmptyPattern(stepCount))}
        onChangeBpm={setBpm}
        onToggleStep={(rIdx, sIdx) => setPattern((prev) => prev.map((r, ri) => (ri === rIdx ? r.map((v, si) => (si === sIdx ? (v ? 0 : 1) : v)) : r)))}
      />

      <SwitchPickerModal
        open={swapSlot !== null} title={`Assign Switch to Pad ${swapSlot ?? ''}`} subtitle="Pick any switch from the catalog to voice this Beatmaker key."
        switches={switches} selectedSwitchId={swapPad?.switchId || switches[0].id} mods={swapPad ? getPadMods(swapPad.flavorId) : globalMods}
        onSelect={(nextId) => { if (swapSlot !== null) setPads((prev) => prev.map((p) => (p.slot === swapSlot ? { ...p, switchId: nextId } : p))); }}
        onClose={() => setSwapSlot(null)}
      />
    </div>
  );
}
