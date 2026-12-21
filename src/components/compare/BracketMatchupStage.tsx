import { ArrowLeftRight, AudioLines, Eye, EyeOff, Play, Square, Trophy, Undo2 } from 'lucide-react';
import type { BracketContender, BracketMatch, BracketModPolicy, BracketSize } from '../../types/bracket';
import type { ModRackState, ProviderSample, SavedModPreset, SwitchProfile } from '../../types/switch';
import { getBracketRoundCount, getBracketRoundLabel, getShortRoundLabel } from '../../utils/bracketEngine';
import { estimateSwitchCostTier } from '../../utils/costPredictor';
import { describeSlotMods } from '../../utils/compareSlots';
import { estimateSwitchDba } from '../../utils/switchDescription';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { SwitchGlyph } from '../SwitchGlyph';
import { CompareSlotModEditor } from './CompareSlotModEditor';

interface ResolvedContenderView {
  entry: BracketContender;
  sw: SwitchProfile;
  provider?: ProviderSample;
  effectiveMods: ModRackState;
}

interface BracketMatchupStageProps {
  size: BracketSize;
  match: BracketMatch;
  matches: BracketMatch[];
  contenderA: ResolvedContenderView;
  contenderB: ResolvedContenderView;
  globalMods: ModRackState;
  savedPresets: SavedModPreset[];
  blindMode: boolean;
  modPolicy: BracketModPolicy;
  showCostPredictor?: boolean;
  canUndo: boolean;
  isSequencing: boolean;
  focusedSide: 'a' | 'b' | null;
  onFocusSide: (side: 'a' | 'b') => void;
  onAudition: (view: ResolvedContenderView, side: 'a' | 'b') => void;
  onBurst?: (view: ResolvedContenderView) => void;
  onReplayBoth: () => void;
  onPickWinner: (entryId: string) => void;
  onToggleReveal: () => void;
  onUndo: () => void;
  onUpdateContenderMods: (entryId: string, next: ModRackState | null) => void;
  onSavePreset?: (name: string, modsOverride?: ModRackState) => void;
  onDeletePreset?: (id: string) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

export function BracketMatchupStage({
  size, match, matches, contenderA, contenderB, globalMods, savedPresets,
  blindMode, modPolicy, showCostPredictor = false, canUndo, isSequencing, focusedSide,
  onFocusSide, onAudition, onBurst, onReplayBoth, onPickWinner, onToggleReveal, onUndo,
  onUpdateContenderMods, onSavePreset, onDeletePreset, onOpenVisualGuide,
}: BracketMatchupStageProps) {
  const hidden = blindMode && !match.revealed;
  const roundLabel = getBracketRoundLabel(size, match.roundIndex);
  const completedCount = matches.filter((m) => Boolean(m.winnerId)).length;
  const totalRounds = getBracketRoundCount(size);
  const matchesInRound = matches.filter((m) => m.roundIndex === match.roundIndex);
  const positionInRound = match.matchIndex + 1;

  const renderCard = (view: ResolvedContenderView, side: 'a' | 'b', keyNum: '1' | '2') => {
    const isFocused = focusedSide === side;
    const isA = side === 'a';
    const label = hidden ? `Contender #${keyNum}` : view.sw.name;
    const rating = view.sw.ratings?.overall ?? 0;
    const tier = estimateSwitchCostTier(view.sw);
    const dba = estimateSwitchDba(view.sw);
    const modSummary = describeSlotMods(modPolicy === 'per-contender' ? view.entry.modsOverride : null, globalMods);

    return (
      <div
        className={`p-4 sm:p-5 rounded-xl bg-canvas border space-y-3.5 transition-colors flex flex-col justify-between min-w-0 ${
          isFocused ? 'border-amber-accent' : 'border-line'
        }`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-amber-accent">
              {hidden ? `MYSTERY #${keyNum}` : `SEED #${view.entry.seed} · ${isA ? 'A' : 'B'}`}
            </span>
            <span className="font-mono text-[11px] text-subtle">
              Key {keyNum}{isFocused ? ' · Ready' : ''}
            </span>
          </div>

          {hidden ? (
            <div className="p-4 rounded-lg bg-surface border border-line-soft text-center space-y-1">
              <div className="text-sm font-bold text-ink">Identity Hidden</div>
              <p className="text-[11px] text-muted font-mono">Name, tier, rating &amp; dBA hidden for blind pick</p>
            </div>
          ) : (
            <div className="flex items-start gap-3 min-w-0">
              <div className="p-1.5 rounded-lg bg-surface border border-line shrink-0">
                <SwitchGlyph sw={view.sw} size={40} detailed />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <h3 className="text-sm sm:text-base font-bold text-ink leading-snug break-words">{view.sw.name}</h3>
                <div className="text-xs text-muted capitalize leading-snug">
                  {view.sw.brand} · {view.sw.type} · {view.sw.soundProfile}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-ink-2 pt-0.5">
                  <span>{view.sw.bottomOutForce}gf</span>
                  <span>· ~{dba} dBA</span>
                  {rating > 0 && <span className="text-amber-accent">· {rating}/100</span>}
                  {showCostPredictor && <span className="text-amber-tint">· {tier.symbols}</span>}
                </div>
              </div>
            </div>
          )}

          {!hidden && view.provider && (
            <div className="text-[11px] text-muted truncate">
              Source: <span className="text-ink-2 font-medium">{view.provider.providerName}</span>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAudition(view, side)}
              className="flex-1 py-2.5 sm:py-2 px-3 min-h-[40px] sm:min-h-0 text-xs font-semibold rounded-lg bg-panel border border-line-strong text-ink hover:border-amber-mid flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 shrink-0" fill="currentColor" />
              Play {hidden ? `#${keyNum}` : (isA ? 'A' : 'B')}
            </button>
            {onBurst && (
              <button
                type="button"
                onClick={() => onBurst(view)}
                className="flex-1 py-2.5 sm:py-2 px-3 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-lg bg-panel border border-line-strong text-ink-3 hover:border-amber-mid flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <AudioLines className="w-3.5 h-3.5 shrink-0" />
                Burst
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onPickWinner(view.entry.entryId)}
            aria-label={`Advance ${label}`}
            className="w-full py-2.5 sm:py-2 px-3 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover flex items-center justify-center gap-1.5 transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Advance {hidden ? `#${keyNum}` : (isA ? 'A' : 'B')}</span>
          </button>

          {modPolicy === 'per-contender' && !hidden && (
            <CompareSlotModEditor
              slotLabel={isA ? 'A' : 'B'}
              accent={isA ? '#F59E0B' : '#06B6D4'}
              sw={view.sw}
              effectiveProvider={view.provider}
              globalMods={globalMods}
              modsOverride={view.entry.modsOverride}
              modSummary={modSummary}
              savedPresets={savedPresets}
              showCostPredictor={showCostPredictor}
              onChangeModsOverride={(next) => onUpdateContenderMods(view.entry.entryId, next)}
              onAudition={() => onAudition(view, side)}
              onTypingBurst={onBurst ? () => onBurst(view) : undefined}
              onSavePreset={onSavePreset}
              onDeletePreset={onDeletePreset}
              onOpenVisualGuide={onOpenVisualGuide}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-4 studio-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-line-soft">
        <div className="space-y-0.5 min-w-0">
          <div className="text-[11px] font-mono text-amber-accent">
            {roundLabel} · Match {positionInRound} of {matchesInRound.length} · {completedCount}/{matches.length} done
          </div>
          <h3 className="text-base font-bold text-ink">
            {hidden ? 'Blind Head-to-Head Matchup' : `${contenderA.sw.name} vs ${contenderB.sw.name}`}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onReplayBoth}
            className="px-3 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-semibold rounded-lg bg-amber-soft border border-amber-mid text-amber-tint hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
          >
            {isSequencing ? <Square className="w-3 h-3" fill="currentColor" /> : <ArrowLeftRight className="w-3.5 h-3.5" />}
            {isSequencing ? 'Stop' : 'Replay Both'}
          </button>
          {blindMode && (
            <button
              type="button"
              onClick={onToggleReveal}
              className="px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-accent flex items-center gap-1 whitespace-nowrap"
            >
              {match.revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {match.revealed ? 'Hide' : 'Reveal'}
            </button>
          )}
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-lg border border-line bg-canvas text-ink-2 hover:border-amber-accent disabled:opacity-40 flex items-center gap-1 whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {renderCard(contenderA, 'a', '1')}
        {renderCard(contenderB, 'b', '2')}
      </div>

      <div className="space-y-1.5 pt-1 border-t border-line-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span>Round Progress</span>
          <span className="hidden sm:inline">Keys <span className="font-mono text-ink">1 / 2</span> audition &amp; focus · <span className="font-mono text-ink">Enter / Space</span> advance</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {Array.from({ length: totalRounds }, (_, r) => {
            const roundMatches = matches.filter((m) => m.roundIndex === r);
            const done = roundMatches.filter((m) => Boolean(m.winnerId)).length;
            const active = r === match.roundIndex;
            return (
              <div
                key={r}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                    : done === roundMatches.length
                      ? 'border-line bg-surface-active text-ink-2'
                      : 'border-line-soft bg-canvas text-muted'
                }`}
              >
                <span>{getShortRoundLabel(size, r)}</span>
                <span className="font-mono">{done}/{roundMatches.length}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
