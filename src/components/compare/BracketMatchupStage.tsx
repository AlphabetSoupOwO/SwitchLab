import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, AudioLines, Check, Eye, EyeOff, Play, Square, Trophy, Undo2 } from 'lucide-react';
import type {
  BracketContender, BracketMatch, BracketModPolicy, BracketScoringMode, BracketSize, BracketState, ScoreCriteria,
} from '../../types/bracket';
import type { ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import { getBracketRoundCount, getBracketRoundLabel, getShortRoundLabel } from '../../utils/bracketEngine';
import { DEFAULT_SCORE_CRITERIA, evaluatePointsMatch, getSeriesTargetWins } from '../../utils/bracketScoring';
import { describeSlotMods } from '../../utils/compareSlots';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import { estimateSwitchDba } from '../../utils/switchDescription';
import { classifyProviderProvenance, isModRackActive } from '../../utils/provenance';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { ProvenanceBadge } from '../ProvenanceBadge';
import { SwitchGlyph } from '../SwitchGlyph';
import { CardPointsEditor, CardSeriesBar, PointsCommitBar } from './BracketScoringControls';
import { CompareSlotModEditor } from './CompareSlotModEditor';

export interface ResolvedContenderView {
  entry: BracketContender;
  sw: SwitchProfile;
  provider?: ProviderSample;
  effectiveMods: ModRackState;
}

interface BracketMatchupStageProps {
  bracketMeta: Pick<BracketState, 'totalRounds' | 'roundLabels'>;
  size: BracketSize;
  scoringMode: BracketScoringMode;
  match: BracketMatch;
  matches: BracketMatch[];
  contenders: ResolvedContenderView[];
  isPairDspFallback: boolean;
  isPairMixedSource?: boolean;
  globalMods: ModRackState;
  savedPresets: SavedModPreset[];
  blindMode: boolean;
  modPolicy: BracketModPolicy;
  showCostPredictor?: boolean;
  canUndo: boolean;
  isSequencing: boolean;
  focusedIndex: number;
  onAudition: (view: ResolvedContenderView, idx: number) => void;
  onBurst?: (view: ResolvedContenderView) => void;
  onReplayAll: () => void;
  onPickWinners: (entryIds: string[]) => void;
  onCommitPoints: (scores: Record<string, ScoreCriteria>, winnerIds: string[]) => void;
  onRecordSeriesWin: (entryId: string) => void;
  onToggleReveal: () => void;
  onUndo: () => void;
  onUpdateContenderMods: (entryId: string, next: ModRackState | null) => void;
  onSavePreset?: (name: string, modsOverride?: ModRackState) => void;
  onDeletePreset?: (id: string) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

const SLOT_LETTERS = ['A', 'B', 'C', 'D'];
const SLOT_ACCENTS = ['#F59E0B', '#06B6D4', '#10B981', '#A78BFA'];

export function BracketMatchupStage({
  bracketMeta, size, scoringMode, match, matches, contenders, isPairDspFallback, isPairMixedSource = false,
  globalMods, savedPresets, blindMode, modPolicy, showCostPredictor = false,
  canUndo, isSequencing, focusedIndex,
  onAudition, onBurst, onReplayAll, onPickWinners, onCommitPoints, onRecordSeriesWin,
  onToggleReveal, onUndo, onUpdateContenderMods, onSavePreset, onDeletePreset, onOpenVisualGuide,
}: BracketMatchupStageProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scores, setScores] = useState<Record<string, ScoreCriteria>>({});
  const [tiePicks, setTiePicks] = useState<string[]>([]);

  useEffect(() => {
    setSelectedIds([]);
    setTiePicks([]);
    const initial: Record<string, ScoreCriteria> = {};
    for (const c of contenders) {
      initial[c.entry.entryId] = match.scores?.[c.entry.entryId] || { ...DEFAULT_SCORE_CRITERIA };
    }
    setScores(initial);
  }, [match.id, match.scores, contenders]);

  const hidden = blindMode && !match.revealed;
  const roundLabel = getBracketRoundLabel(size, match.roundIndex, bracketMeta);
  const nonByeMatches = useMemo(() => matches.filter((m) => !m.isBye), [matches]);
  const completedCount = nonByeMatches.filter((m) => Boolean(m.winnerId)).length;
  const totalRounds = getBracketRoundCount(size, bracketMeta);
  const roundNonByes = nonByeMatches.filter((m) => m.roundIndex === match.roundIndex);
  const positionInRound = Math.max(1, roundNonByes.findIndex((m) => m.id === match.id) + 1);
  const targetWins = getSeriesTargetWins(scoringMode);
  const multiAdvancers = match.advancersCount > 1;
  const pointsEval = useMemo(() => evaluatePointsMatch(match, scores), [match, scores]);

  const shortTag = (idx: number) => (hidden ? `#${idx + 1}` : SLOT_LETTERS[idx] || `#${idx + 1}`);
  const gridColsClass = contenders.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2';

  const toggleMultiPick = (entryId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(entryId)) return prev.filter((id) => id !== entryId);
      if (prev.length >= match.advancersCount) return [...prev.slice(1), entryId];
      return [...prev, entryId];
    });
  };

  const handleTieBreak = (entryId: string) => {
    const needed = Math.max(1, match.advancersCount - pointsEval.autoWinners.length);
    const nextTiePicks = tiePicks.includes(entryId) ? tiePicks : [...tiePicks, entryId];
    if (nextTiePicks.length >= needed) {
      onCommitPoints(scores, [...pointsEval.autoWinners, ...nextTiePicks].slice(0, match.advancersCount));
    } else {
      setTiePicks(nextTiePicks);
    }
  };

  const headerTitle = hidden
    ? contenders.length > 2 ? `Blind ${contenders.length}-Way Pod` : 'Blind Head-to-Head Matchup'
    : contenders.map((c) => c.sw.name).join(' vs ');

  return (
    <section className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-4 studio-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-line-soft">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono">
            <span className="text-amber-accent">
              {roundLabel} · Match {positionInRound} of {roundNonByes.length} · {completedCount}/{nonByeMatches.length} done
            </span>
            {contenders.length > 2 && (
              <span className="text-ink-2">· {contenders.length}-way (top {match.advancersCount})</span>
            )}
            {isPairDspFallback && (
              <ProvenanceBadge
                kind="modeled"
                label="DSP fallback"
                title="No shared scraped mic rig for this matchup — SwitchLab Physical DSP synthesizes all contenders for a level playing field."
              />
            )}
            {!isPairDspFallback && isPairMixedSource && (
              <ProvenanceBadge
                kind="mixed"
                label="Mixed source"
                title="Contenders use different recording rigs (mic/board setups differ) — tonal comparisons include room and board coloration."
              />
            )}
          </div>
          <h3 className="text-base font-bold text-ink leading-snug break-words">{headerTitle}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button" onClick={onReplayAll}
            className="px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded-lg bg-amber-soft border border-amber-mid text-amber-tint hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
          >
            {isSequencing ? <Square className="w-3 h-3" fill="currentColor" /> : <ArrowLeftRight className="w-3.5 h-3.5" />}
            {isSequencing ? 'Stop' : contenders.length > 2 ? 'Replay All' : 'Replay Both'}
          </button>
          {blindMode && (
            <button
              type="button" onClick={onToggleReveal}
              className="px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-accent flex items-center gap-1 whitespace-nowrap"
            >
              {match.revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {match.revealed ? 'Hide' : 'Reveal'}
            </button>
          )}
          <button
            type="button" disabled={!canUndo} onClick={onUndo}
            className="px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-accent disabled:opacity-40 flex items-center gap-1 whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${gridColsClass} gap-3.5`}>
        {contenders.map((view, idx) => {
          const isFocused = focusedIndex === idx;
          const keyNum = idx + 1;
          const slotLabel = SLOT_LETTERS[idx] || String(keyNum);
          const rating = view.sw.ratings?.overall ?? 0;
          const tier = estimateSwitchCostTier(view.sw);
          const dba = estimateSwitchDba(view.sw);
          const modSummary = describeSlotMods(modPolicy === 'per-contender' ? view.entry.modsOverride : null, globalMods);
          const isSelected = selectedIds.includes(view.entry.entryId);
          const seriesWins = match.seriesWins?.[view.entry.entryId] || 0;
          const isClinched = (scoringMode === 'bo3' || scoringMode === 'bo5') && seriesWins >= targetWins;

          return (
            <div
              key={view.entry.entryId}
              className={`p-3.5 sm:p-4 rounded-xl bg-canvas border space-y-3 transition-colors flex flex-col justify-between min-w-0 ${
                isSelected || isClinched ? 'border-amber-mid bg-amber-soft/20' : isFocused ? 'border-amber-accent' : 'border-line'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-amber-accent">
                    {hidden ? `MYSTERY #${keyNum}` : `SEED #${view.entry.seed} · ${slotLabel}`}
                  </span>
                  <span className="font-mono text-[11px] text-subtle">
                    Key {keyNum}{isFocused ? ' · Ready' : ''}
                  </span>
                </div>

                {hidden ? (
                  <div className="p-3.5 rounded-lg bg-surface border border-line-soft text-center space-y-1">
                    <div className="text-sm font-bold text-ink">Identity Hidden</div>
                    <p className="text-[11px] text-muted font-mono">Name, tier, rating &amp; dBA hidden</p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-surface border border-line shrink-0">
                      <SwitchGlyph sw={view.sw} size={36} detailed />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <h3 className="text-sm font-bold text-ink leading-snug break-words">{view.sw.name}</h3>
                      <div className="text-[11px] text-muted capitalize leading-snug">
                        {view.sw.brand} · {view.sw.type} · {view.sw.soundProfile}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-mono text-ink-2 pt-0.5">
                        <span>{view.sw.bottomOutForce}gf</span>
                        <span title="Estimated loudness (modeled, not SPL-meter measured)">· ~{dba} dBA est.</span>
                        {rating > 0 && <span className="text-amber-accent" title="Derived rating estimate">· {rating}/100</span>}
                        {showCostPredictor && <span className="text-amber-tint">· {tier.symbols}</span>}
                      </div>
                    </div>
                  </div>
                )}

                {!hidden && view.provider && (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-muted min-w-0">
                    <span className="truncate">
                      Source: <span className="text-ink-2 font-medium">{view.provider.providerName}</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <ProvenanceBadge
                        kind={classifyProviderProvenance(view.provider).kind}
                        label={classifyProviderProvenance(view.provider).label}
                        title={classifyProviderProvenance(view.provider).detail}
                        showIcon={false}
                      />
                      {isModRackActive(view.effectiveMods) && (
                        <ProvenanceBadge
                          kind="modeled"
                          label="Mod Sim"
                          title="Active mod rack is simulated in real time via RBJ biquad DSP."
                          showIcon={false}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button" onClick={() => onAudition(view, idx)}
                    className="flex-1 py-2 px-2.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-lg bg-panel border border-line-strong text-ink hover:border-amber-mid flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 shrink-0" fill="currentColor" />
                    Play {shortTag(idx)}
                  </button>
                  {onBurst && (
                    <button
                      type="button" onClick={() => onBurst(view)}
                      className="flex-1 py-2 px-2.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg bg-panel border border-line-strong text-ink-3 hover:border-amber-mid flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <AudioLines className="w-3.5 h-3.5 shrink-0" />
                      Burst
                    </button>
                  )}
                </div>

                {scoringMode === 'points' && (
                  <CardPointsEditor
                    criteria={scores[view.entry.entryId]}
                    onChange={(next) => {
                      setTiePicks([]);
                      setScores((prev) => ({ ...prev, [view.entry.entryId]: next }));
                    }}
                  />
                )}

                {(scoringMode === 'bo3' || scoringMode === 'bo5') && (
                  <CardSeriesBar
                    scoringMode={scoringMode}
                    wins={seriesWins}
                    clinched={isClinched}
                    onWinRound={() => onRecordSeriesWin(view.entry.entryId)}
                  />
                )}

                {scoringMode === 'single' && !multiAdvancers && (
                  <button
                    type="button" onClick={() => onPickWinners([view.entry.entryId])}
                    className="w-full py-2.5 sm:py-2 px-3 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    Advance {shortTag(idx)}
                  </button>
                )}

                {scoringMode === 'single' && multiAdvancers && (
                  <button
                    type="button" onClick={() => toggleMultiPick(view.entry.entryId)}
                    className={`w-full py-2.5 sm:py-2 px-3 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg border flex items-center justify-center gap-1.5 transition-colors ${
                      isSelected
                        ? 'bg-cta text-cta-ink border-cta'
                        : 'bg-amber-soft border-amber-mid text-amber-tint hover:opacity-90'
                    }`}
                  >
                    {isSelected ? <Check className="w-3.5 h-3.5" /> : <Trophy className="w-3.5 h-3.5" />}
                    {isSelected ? `Selected (${shortTag(idx)})` : `Select ${shortTag(idx)}`}
                  </button>
                )}

                {modPolicy === 'per-contender' && !hidden && (
                  <CompareSlotModEditor
                    slotLabel={slotLabel}
                    accent={SLOT_ACCENTS[idx % SLOT_ACCENTS.length]}
                    sw={view.sw}
                    effectiveProvider={view.provider}
                    globalMods={globalMods}
                    modsOverride={view.entry.modsOverride}
                    modSummary={modSummary}
                    savedPresets={savedPresets}
                    showCostPredictor={showCostPredictor}
                    onChangeModsOverride={(next) => onUpdateContenderMods(view.entry.entryId, next)}
                    onAudition={() => onAudition(view, idx)}
                    onTypingBurst={onBurst ? () => onBurst(view) : undefined}
                    onSavePreset={onSavePreset}
                    onDeletePreset={onDeletePreset}
                    onOpenVisualGuide={onOpenVisualGuide}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {scoringMode === 'single' && multiAdvancers && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-muted">Select {match.advancersCount} switches to advance from this pod ({selectedIds.length}/{match.advancersCount}).</span>
          <button
            type="button"
            disabled={selectedIds.length !== match.advancersCount}
            onClick={() => onPickWinners(selectedIds)}
            className="w-full sm:w-auto px-4 py-2 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover disabled:opacity-45 flex items-center justify-center gap-1.5"
          >
            <Trophy className="w-3.5 h-3.5" />
            Advance Selected ({selectedIds.length}/{match.advancersCount})
          </button>
        </div>
      )}

      {scoringMode === 'points' && (
        <PointsCommitBar
          hasTie={pointsEval.hasTieAtCutoff}
          tiedLabels={pointsEval.tiedEntryIds
            .filter((id) => !tiePicks.includes(id))
            .map((entryId) => {
              const i = contenders.findIndex((c) => c.entry.entryId === entryId);
              const score = pointsEval.ranked.find((r) => r.entryId === entryId)?.total ?? 0;
              return { entryId, label: shortTag(Math.max(0, i)), total: score };
            })}
          advancersCount={match.advancersCount}
          autoWinnerCount={pointsEval.autoWinners.length + tiePicks.length}
          onCommit={() => onCommitPoints(scores, pointsEval.autoWinners)}
          onBreakTie={handleTieBreak}
        />
      )}

      <div className="space-y-1.5 pt-1 border-t border-line-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span>Round Progress</span>
          <span className="hidden sm:inline">
            Keys <span className="font-mono text-ink">1–{contenders.length}</span> audition &amp; focus
            {scoringMode !== 'points' && <> · <span className="font-mono text-ink">Enter / Space</span> {scoringMode === 'single' ? 'advance' : '+1 win'}</>}
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {Array.from({ length: totalRounds }, (_, r) => {
            const roundMatches = nonByeMatches.filter((m) => m.roundIndex === r);
            const done = roundMatches.filter((m) => Boolean(m.winnerId)).length;
            const active = r === match.roundIndex;
            return (
              <div
                key={r}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                    : done === roundMatches.length && roundMatches.length > 0
                      ? 'border-line bg-surface-active text-ink-2'
                      : 'border-line-soft bg-canvas text-muted'
                }`}
              >
                <span>{getShortRoundLabel(size, r, bracketMeta)}</span>
                <span className="font-mono">{done}/{roundMatches.length}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
