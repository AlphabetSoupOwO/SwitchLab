import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, Link2, Link2Off, RotateCcw } from 'lucide-react';
import type { BracketModPolicy, BracketSeedMode, BracketSize, BracketState } from '../../types/bracket';
import type { ModRackState, SavedModPreset, SoundProfile, SwitchProfile, SwitchType } from '../../types/switch';
import {
  advanceBracketWinner, computeBracketSummary, createBracketState, saveBracketState, undoLastBracketPick,
} from '../../utils/bracketEngine';
import { extractBracketWinnerInput, type BracketWinnerInput } from '../../utils/bracketWinners';
import { pickBestNonDspProviderId, resolveSameSourceHierarchy } from '../../utils/compareSourceHierarchy';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { BracketMatchupStage } from './BracketMatchupStage';
import { BracketSetupPanel } from './BracketSetupPanel';
import { BracketSummaryPanel } from './BracketSummaryPanel';
import { BracketTreeView } from './BracketTreeView';

interface CompareBracketViewProps {
  switches: SwitchProfile[];
  globalMods: ModRackState;
  savedPresets: SavedModPreset[];
  lockSameProvider: boolean;
  rejectDspFallback: boolean;
  showCostPredictor?: boolean;
  bracket: BracketState | null;
  onChangeBracket: (next: BracketState | null) => void;
  onToggleLockSameProvider: () => void;
  onRejectDspFallback: () => void;
  onAllowDspFallback: () => void;
  onLoadWinnerToSlotA: (switchId: string) => void;
  onBracketWinner?: (winner: BracketWinnerInput) => void;
  onUndoBracketWinner?: (switchId: string) => void;
  onViewWinnersInRepo?: () => void;
  onAudition: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
  onTypingBurst?: (sw: SwitchProfile, providerId?: string, modsOverride?: ModRackState) => void;
  onSavePreset?: (name: string, modsOverride?: ModRackState) => void;
  onDeletePreset?: (id: string) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function CompareBracketView({
  switches, globalMods, savedPresets, lockSameProvider, rejectDspFallback, showCostPredictor = false,
  bracket, onChangeBracket, onToggleLockSameProvider, onRejectDspFallback, onAllowDspFallback,
  onLoadWinnerToSlotA, onBracketWinner, onUndoBracketWinner, onViewWinnersInRepo,
  onAudition, onTypingBurst, onSavePreset, onDeletePreset, onOpenVisualGuide,
}: CompareBracketViewProps) {
  const [focusedSide, setFocusedSide] = useState<'a' | 'b' | null>('a');
  const [isSequencing, setIsSequencing] = useState(false);
  const seqTimersRef = useRef<number[]>([]);

  const stopSequence = useCallback(() => {
    seqTimersRef.current.forEach((id) => window.clearTimeout(id));
    seqTimersRef.current = [];
    setIsSequencing(false);
  }, []);

  useEffect(() => () => stopSequence(), [stopSequence]);
  useEffect(() => { saveBracketState(bracket); }, [bracket]);

  const switchMap = useMemo(() => new Map(switches.map((s) => [s.id, s])), [switches]);
  const contenderMap = useMemo(
    () => new Map((bracket?.contenders || []).map((c) => [c.entryId, c])),
    [bracket]
  );

  const activeMatch = useMemo(() => {
    if (!bracket || !bracket.activeMatchId) return null;
    return bracket.matches.find((m) => m.id === bracket.activeMatchId) || null;
  }, [bracket]);

  const bracketSwitches = useMemo(() => {
    if (!bracket) return [];
    return bracket.contenders
      .map((c) => switchMap.get(c.switchId))
      .filter((s): s is SwitchProfile => Boolean(s));
  }, [bracket, switchMap]);

  const sourcePlan = useMemo(
    () => (lockSameProvider && bracketSwitches.length > 0 ? resolveSameSourceHierarchy(bracketSwitches, rejectDspFallback) : null),
    [lockSameProvider, bracketSwitches, rejectDspFallback]
  );

  const resolveProviderFor = useCallback((sw: SwitchProfile) => {
    if (lockSameProvider && sourcePlan) {
      if (sourcePlan.mode === 'common-scraped' || sourcePlan.mode === 'dsp-fallback') {
        return sw.providers.find((p) => p.providerId === sourcePlan.providerId) || sw.providers[0];
      }
      const bestNonDsp = pickBestNonDspProviderId(sw);
      return sw.providers.find((p) => p.providerId === bestNonDsp) || sw.providers[0];
    }
    return sw.providers[0];
  }, [lockSameProvider, sourcePlan]);

  const resolvedPair = useMemo(() => {
    if (!bracket || !activeMatch?.slotA || !activeMatch?.slotB) return null;
    const cA = contenderMap.get(activeMatch.slotA);
    const cB = contenderMap.get(activeMatch.slotB);
    const swA = cA ? switchMap.get(cA.switchId) || switches[0] : undefined;
    const swB = cB ? switchMap.get(cB.switchId) || switches[0] : undefined;
    if (!cA || !cB || !swA || !swB) return null;
    return {
      a: { entry: cA, sw: swA, provider: resolveProviderFor(swA), effectiveMods: bracket.modPolicy === 'per-contender' && cA.modsOverride ? cA.modsOverride : globalMods },
      b: { entry: cB, sw: swB, provider: resolveProviderFor(swB), effectiveMods: bracket.modPolicy === 'per-contender' && cB.modsOverride ? cB.modsOverride : globalMods },
    };
  }, [bracket, activeMatch, contenderMap, switchMap, switches, resolveProviderFor, globalMods]);

  const handleAudition = useCallback((
    view: { entry: NonNullable<typeof resolvedPair>['a']['entry']; sw: SwitchProfile; provider?: SwitchProfile['providers'][number]; effectiveMods: ModRackState },
    side: 'a' | 'b'
  ) => {
    setFocusedSide(side);
    onAudition(view.sw, view.provider?.providerId, view.effectiveMods);
  }, [onAudition]);

  const handlePickWinner = useCallback((entryId: string) => {
    if (!bracket || !activeMatch) return;
    stopSequence();
    const next = advanceBracketWinner(bracket, activeMatch.id, entryId);
    onChangeBracket(next);
    if (next.completed && !bracket.completed && onBracketWinner) {
      const doneSummary = computeBracketSummary(next, switchMap);
      const winnerInput = doneSummary ? extractBracketWinnerInput(next, doneSummary, switchMap) : null;
      if (winnerInput) onBracketWinner(winnerInput);
    }
    setFocusedSide('a');
  }, [bracket, activeMatch, stopSequence, onChangeBracket, onBracketWinner, switchMap]);

  const handleReplayBoth = useCallback(() => {
    if (!resolvedPair) return;
    if (isSequencing) return stopSequence();
    stopSequence();
    setIsSequencing(true);
    handleAudition(resolvedPair.a, 'a');
    seqTimersRef.current.push(window.setTimeout(() => handleAudition(resolvedPair.b, 'b'), 460));
    seqTimersRef.current.push(window.setTimeout(() => setIsSequencing(false), 900));
  }, [resolvedPair, isSequencing, stopSequence, handleAudition]);

  useEffect(() => {
    if (!resolvedPair || !activeMatch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.repeat) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === '1') { handleAudition(resolvedPair.a, 'a'); return; }
      if (e.key === '2') { handleAudition(resolvedPair.b, 'b'); return; }
      if ((e.key === 'Enter' || e.key === ' ') && focusedSide) {
        e.preventDefault();
        handlePickWinner(focusedSide === 'a' ? resolvedPair.a.entry.entryId : resolvedPair.b.entry.entryId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resolvedPair, activeMatch, focusedSide, handleAudition, handlePickWinner]);

  const handleStartBracket = (opts: {
    size: BracketSize; seedMode: BracketSeedMode; filterType: SwitchType | 'all'; filterSound: SoundProfile | 'all';
    blindMode: boolean; modPolicy: BracketModPolicy; switchIds: string[];
  }) => {
    stopSequence();
    onChangeBracket(createBracketState(opts));
    setFocusedSide('a');
  };

  const summary = useMemo(() => (bracket ? computeBracketSummary(bracket, switchMap) : null), [bracket, switchMap]);
  const isDspFallback = Boolean(lockSameProvider && sourcePlan?.mode === 'dsp-fallback');
  const isDspRejected = Boolean(lockSameProvider && sourcePlan?.mode === 'mixed' && sourcePlan.reason === 'dsp-rejected');

  return (
    <div className="space-y-4">
      <div className={`px-3 py-2 rounded-xl border text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-2 text-ink-2 ${
        isDspFallback ? 'border-amber-mid bg-amber-soft/50' : 'border-line bg-surface'
      }`}>
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          {isDspFallback ? (
            <Cpu className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : !lockSameProvider || sourcePlan?.mode === 'common-scraped' || !bracket ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          )}
          <span className="leading-snug">
            {!bracket
              ? 'Fairness rule: Same Source mode tries a shared scraped mic rig first, then SwitchLab Physical DSP.'
              : isDspFallback
                ? <>No common scraped source across bracket contenders — using <strong>SwitchLab Physical DSP</strong> for fairness.</>
                : sourcePlan?.mode === 'common-scraped'
                  ? <>Matched bracket source: <strong>{sourcePlan.providerName}</strong>.</>
                  : isDspRejected
                    ? 'Mixed sources across bracket contenders (SwitchLab DSP fallback rejected).'
                    : 'Any Source enabled — contenders use their default recording rigs.'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button" onClick={onToggleLockSameProvider}
            className="px-2.5 py-1 rounded-md border border-line bg-canvas text-ink-2 hover:border-amber-accent text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            {lockSameProvider ? <Link2 className="w-3 h-3" /> : <Link2Off className="w-3 h-3" />}
            {lockSameProvider ? 'Same Source' : 'Any Source'}
          </button>
          {isDspFallback && (
            <button type="button" onClick={onRejectDspFallback} className="px-2.5 py-1 rounded-md border border-amber-mid bg-surface text-amber-tint text-[11px] font-medium whitespace-nowrap">
              Reject DSP
            </button>
          )}
          {isDspRejected && (
            <button type="button" onClick={onAllowDspFallback} className="px-2.5 py-1 rounded-md border border-amber-mid bg-amber-soft text-amber-tint text-[11px] font-medium whitespace-nowrap">
              Use SwitchLab DSP
            </button>
          )}
          {bracket && !bracket.completed && (
            <button
              type="button" onClick={() => { stopSequence(); onChangeBracket(null); }}
              className="px-2.5 py-1 rounded-md border border-line bg-canvas text-muted hover:text-ink text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>

      {!bracket && (
        <BracketSetupPanel
          switches={switches}
          lockSameProvider={lockSameProvider}
          showCostPredictor={showCostPredictor}
          onStart={handleStartBracket}
        />
      )}

      {bracket && !bracket.completed && activeMatch && resolvedPair && (
        <BracketMatchupStage
          size={bracket.size}
          match={activeMatch}
          matches={bracket.matches}
          contenderA={resolvedPair.a}
          contenderB={resolvedPair.b}
          globalMods={globalMods}
          savedPresets={savedPresets}
          blindMode={bracket.blindMode}
          modPolicy={bracket.modPolicy}
          showCostPredictor={showCostPredictor}
          canUndo={bracket.history.length > 0}
          isSequencing={isSequencing}
          focusedSide={focusedSide}
          onFocusSide={setFocusedSide}
          onAudition={handleAudition}
          onBurst={onTypingBurst ? (v) => onTypingBurst(v.sw, v.provider?.providerId, v.effectiveMods) : undefined}
          onReplayBoth={handleReplayBoth}
          onPickWinner={handlePickWinner}
          onToggleReveal={() => {
            onChangeBracket({
              ...bracket,
              matches: bracket.matches.map((m) => (m.id === activeMatch.id ? { ...m, revealed: !m.revealed } : m)),
            });
          }}
          onUndo={() => { stopSequence(); onChangeBracket(undoLastBracketPick(bracket)); }}
          onUpdateContenderMods={(entryId, next) => {
            onChangeBracket({
              ...bracket,
              contenders: bracket.contenders.map((c) => (c.entryId === entryId ? { ...c, modsOverride: next } : c)),
            });
          }}
          onSavePreset={onSavePreset}
          onDeletePreset={onDeletePreset}
          onOpenVisualGuide={onOpenVisualGuide}
        />
      )}

      {bracket && bracket.completed && summary && (
        <BracketSummaryPanel
          state={bracket}
          summary={summary}
          switchMap={switchMap}
          showCostPredictor={showCostPredictor}
          onLoadWinnerToSlotA={onLoadWinnerToSlotA}
          onViewWinnersInRepo={onViewWinnersInRepo}
          onUndoLastPick={() => {
            const winnerSwitchId = contenderMap.get(summary.winnerId)?.switchId;
            if (winnerSwitchId) onUndoBracketWinner?.(winnerSwitchId);
            onChangeBracket(undoLastBracketPick(bracket));
          }}
          onNewBracket={() => { stopSequence(); onChangeBracket(null); }}
        />
      )}

      {bracket && (
        <BracketTreeView
          size={bracket.size}
          matches={bracket.matches}
          contenders={bracket.contenders}
          switchMap={switchMap}
          activeMatchId={bracket.activeMatchId}
          blindMode={bracket.blindMode}
          defaultExpanded={bracket.completed}
        />
      )}
    </div>
  );
}
