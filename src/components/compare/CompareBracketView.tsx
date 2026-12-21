import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, Link2, Link2Off, RotateCcw } from 'lucide-react';
import type {
  BracketCustomConfig, BracketModPolicy, BracketSeedMode, BracketSize, BracketState, ScoreCriteria,
} from '../../types/bracket';
import type { ModRackState, SavedModPreset, SoundProfile, SwitchProfile, SwitchType } from '../../types/switch';
import {
  advanceBracketWinners, computeBracketSummary, createBracketState, recordSeriesWin, saveBracketState,
  submitMatchPoints, undoLastBracketPick,
} from '../../utils/bracketEngine';
import { getMatchParticipants } from '../../utils/bracketScoring';
import { extractBracketWinnerInput, type BracketWinnerInput } from '../../utils/bracketWinners';
import { pickBestNonDspProviderId, resolveSameSourceHierarchy } from '../../utils/compareSourceHierarchy';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { BracketMatchupStage, type ResolvedContenderView } from './BracketMatchupStage';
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
  const [focusedIndex, setFocusedIndex] = useState(0);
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
  const contenderMap = useMemo(() => new Map((bracket?.contenders || []).map((c) => [c.entryId, c])), [bracket]);

  const activeMatch = useMemo(() => {
    if (!bracket || !bracket.activeMatchId) return null;
    return bracket.matches.find((m) => m.id === bracket.activeMatchId) || null;
  }, [bracket]);

  const bracketSwitches = useMemo(() => {
    if (!bracket) return [];
    return bracket.contenders.map((c) => switchMap.get(c.switchId)).filter((s): s is SwitchProfile => Boolean(s));
  }, [bracket, switchMap]);

  const sourcePlan = useMemo(
    () => (lockSameProvider && bracketSwitches.length > 0 ? resolveSameSourceHierarchy(bracketSwitches, rejectDspFallback) : null),
    [lockSameProvider, bracketSwitches, rejectDspFallback]
  );

  const resolvedContenders = useMemo<ResolvedContenderView[]>(() => {
    if (!bracket || !activeMatch) return [];
    const participantIds = getMatchParticipants(activeMatch);
    const activeSwitches = participantIds
      .map((id) => switchMap.get(contenderMap.get(id)?.switchId || ''))
      .filter((s): s is SwitchProfile => Boolean(s));
    const pairPlan = lockSameProvider && activeSwitches.length >= 2
      ? resolveSameSourceHierarchy(activeSwitches, rejectDspFallback)
      : sourcePlan;

    return participantIds.map((entryId): ResolvedContenderView | null => {
      const entry = contenderMap.get(entryId);
      const sw = (entry && switchMap.get(entry.switchId)) || switches[0];
      if (!entry || !sw) return null;
      let provider: SwitchProfile['providers'][number] | undefined = sw.providers[0];
      if (lockSameProvider && pairPlan) {
        if (pairPlan.mode === 'common-scraped' || pairPlan.mode === 'dsp-fallback') {
          provider = sw.providers.find((p) => p.providerId === pairPlan.providerId) || sw.providers[0];
        } else {
          const bestNonDsp = pickBestNonDspProviderId(sw);
          provider = sw.providers.find((p) => p.providerId === bestNonDsp) || sw.providers[0];
        }
      }
      return {
        entry, sw, provider,
        effectiveMods: bracket.modPolicy === 'per-contender' && entry.modsOverride ? entry.modsOverride : globalMods,
      };
    }).filter((v): v is ResolvedContenderView => v !== null);
  }, [bracket, activeMatch, contenderMap, switchMap, switches, lockSameProvider, rejectDspFallback, sourcePlan, globalMods]);

  const pairSourcePlan = useMemo(() => {
    if (resolvedContenders.length < 2) return null;
    if (!lockSameProvider) {
      const ids = new Set(resolvedContenders.map((c) => c.provider?.providerId || 'switchlab-dsp'));
      const allHaveAudio = resolvedContenders.every(
        (c) => c.provider && c.provider.providerId !== 'switchlab-dsp' && c.provider.providerId !== 'keybumps-studio' && Boolean(c.provider.audioUrl)
      );
      return {
        mode: ids.size > 1
          ? 'mixed' as const
          : !allHaveAudio
            ? 'dsp-fallback' as const
            : 'common-scraped' as const,
      };
    }
    return resolveSameSourceHierarchy(resolvedContenders.map((c) => c.sw), rejectDspFallback);
  }, [lockSameProvider, resolvedContenders, rejectDspFallback]);
  const isPairDspFallback = pairSourcePlan?.mode === 'dsp-fallback';
  const isPairMixedSource = pairSourcePlan?.mode === 'mixed';

  const applyBracketUpdate = useCallback((next: BracketState) => {
    onChangeBracket(next);
    if (next.completed && (!bracket || !bracket.completed) && onBracketWinner) {
      const doneSummary = computeBracketSummary(next, switchMap);
      const winnerInput = doneSummary ? extractBracketWinnerInput(next, doneSummary, switchMap) : null;
      if (winnerInput) onBracketWinner(winnerInput);
    }
  }, [bracket, onChangeBracket, onBracketWinner, switchMap]);

  const handleAudition = useCallback((view: ResolvedContenderView, idx: number) => {
    setFocusedIndex(idx);
    onAudition(view.sw, view.provider?.providerId, view.effectiveMods);
  }, [onAudition]);

  const handlePickWinners = useCallback((entryIds: string[]) => {
    if (!bracket || !activeMatch) return;
    stopSequence();
    applyBracketUpdate(advanceBracketWinners(bracket, activeMatch.id, entryIds));
    setFocusedIndex(0);
  }, [bracket, activeMatch, stopSequence, applyBracketUpdate]);

  const handleCommitPoints = useCallback((scores: Record<string, ScoreCriteria>, winnerIds: string[]) => {
    if (!bracket || !activeMatch) return;
    stopSequence();
    applyBracketUpdate(submitMatchPoints(bracket, activeMatch.id, scores, winnerIds));
    setFocusedIndex(0);
  }, [bracket, activeMatch, stopSequence, applyBracketUpdate]);

  const handleSeriesWin = useCallback((entryId: string) => {
    if (!bracket || !activeMatch) return;
    stopSequence();
    const next = recordSeriesWin(bracket, activeMatch.id, entryId);
    applyBracketUpdate(next);
    if (next.activeMatchId !== bracket.activeMatchId) setFocusedIndex(0);
  }, [bracket, activeMatch, stopSequence, applyBracketUpdate]);

  const handleReplayAll = useCallback(() => {
    if (resolvedContenders.length === 0) return;
    if (isSequencing) return stopSequence();
    stopSequence();
    setIsSequencing(true);
    resolvedContenders.forEach((view, idx) => {
      seqTimersRef.current.push(window.setTimeout(() => handleAudition(view, idx), idx * 450));
    });
    seqTimersRef.current.push(window.setTimeout(() => setIsSequencing(false), resolvedContenders.length * 450 + 420));
  }, [resolvedContenders, isSequencing, stopSequence, handleAudition]);

  useEffect(() => {
    if (!bracket || !activeMatch || resolvedContenders.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.repeat) return;
      if (document.querySelector('[role="dialog"]')) return;
      const num = Number(e.key);
      if (num >= 1 && num <= resolvedContenders.length) {
        handleAudition(resolvedContenders[num - 1], num - 1);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const target = resolvedContenders[focusedIndex];
        if (!target) return;
        const mode = bracket.scoringMode || 'single';
        if (mode === 'single' && activeMatch.advancersCount === 1) {
          e.preventDefault();
          handlePickWinners([target.entry.entryId]);
        } else if (mode === 'bo3' || mode === 'bo5') {
          e.preventDefault();
          handleSeriesWin(target.entry.entryId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bracket, activeMatch, resolvedContenders, focusedIndex, handleAudition, handlePickWinners, handleSeriesWin]);

  const handleStartBracket = (opts: {
    size: BracketSize; seedMode: BracketSeedMode; filterType: SwitchType | 'all'; filterSound: SoundProfile | 'all';
    blindMode: boolean; modPolicy: BracketModPolicy; switchIds: string[]; customConfig?: BracketCustomConfig;
  }) => {
    stopSequence();
    onChangeBracket(createBracketState(opts));
    setFocusedIndex(0);
  };

  const summary = useMemo(() => (bracket ? computeBracketSummary(bracket, switchMap) : null), [bracket, switchMap]);
  const isDspFallback = Boolean(lockSameProvider && sourcePlan?.mode === 'dsp-fallback');
  const isDspRejected = Boolean(lockSameProvider && sourcePlan?.mode === 'mixed' && sourcePlan.reason === 'dsp-rejected');

  return (
    <div className="space-y-4">
      <div className={`px-3 py-2 rounded-xl border text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-2 text-ink-2 ${
        isDspFallback || isDspRejected || (bracket && !lockSameProvider) ? 'border-amber-mid bg-amber-soft/45' : 'border-line bg-surface'
      }`}>
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          {isDspFallback ? (
            <Cpu className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : !lockSameProvider || isDspRejected ? (
            <AlertTriangle className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : sourcePlan?.mode === 'common-scraped' || !bracket ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-accent shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
          )}
          <span className="leading-snug">
            {!bracket
              ? lockSameProvider
                ? 'Fairness rule: Same Source mode tries a shared single-rig scraped source first, then SwitchLab Physical DSP.'
                : 'Mixed-rig warning: Any Source is enabled — contenders may use different mic/board rigs or DSP fallback.'
              : isDspFallback
                ? <>No common scraped source across bracket contenders — using <strong>SwitchLab Physical DSP</strong> for fairness.</>
                : sourcePlan?.mode === 'common-scraped'
                  ? <>Matched bracket source: <strong>{sourcePlan.providerName}</strong> (single-rig, non-lab).</>
                  : isDspRejected
                    ? 'Mixed sources across bracket contenders (SwitchLab DSP fallback rejected — mic/board rigs differ).'
                    : 'Any Source enabled — mixed rigs possible; contenders use their default recording rigs or DSP fallback.'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button" aria-pressed={lockSameProvider} onClick={onToggleLockSameProvider}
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
          rejectDspFallback={rejectDspFallback}
          showCostPredictor={showCostPredictor}
          onStart={handleStartBracket}
        />
      )}

      {bracket && !bracket.completed && activeMatch && resolvedContenders.length >= 2 && (
        <BracketMatchupStage
          bracketMeta={bracket}
          size={bracket.size}
          scoringMode={bracket.scoringMode || 'single'}
          match={activeMatch}
          matches={bracket.matches}
          contenders={resolvedContenders}
          isPairDspFallback={isPairDspFallback}
          isPairMixedSource={isPairMixedSource}
          globalMods={globalMods}
          savedPresets={savedPresets}
          blindMode={bracket.blindMode}
          modPolicy={bracket.modPolicy}
          showCostPredictor={showCostPredictor}
          canUndo={bracket.history.length > 0}
          isSequencing={isSequencing}
          focusedIndex={focusedIndex}
          onAudition={handleAudition}
          onBurst={onTypingBurst ? (v) => onTypingBurst(v.sw, v.provider?.providerId, v.effectiveMods) : undefined}
          onReplayAll={handleReplayAll}
          onPickWinners={handlePickWinners}
          onCommitPoints={handleCommitPoints}
          onRecordSeriesWin={handleSeriesWin}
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
          sourceMode={!lockSameProvider ? 'mixed' : sourcePlan?.mode}
          sourceProviderName={sourcePlan?.mode === 'common-scraped' ? sourcePlan.providerName : undefined}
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
          bracketMeta={bracket}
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
