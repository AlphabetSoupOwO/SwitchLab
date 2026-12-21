import type { ModRackState, SoundProfile, SwitchType } from './switch';

export type BracketSize = number;
export type BracketFormatMode = 'standard' | 'custom';
export type BracketSeedMode = 'random' | 'filter' | 'manual';
export type BracketModPolicy = 'locked' | 'per-contender';
export type BracketScoringMode = 'single' | 'points' | 'bo3' | 'bo5';
export type BracketPodSize = 2 | 3 | 4;
export type BracketAdvancers = 1 | 2;
export type BracketPinMode = 'round1' | 'auto-bye' | 'round-seed';

export interface BracketRoundRule {
  podSize: BracketPodSize;
  advancers: BracketAdvancers;
}

export interface BracketPinnedSlot {
  switchId: string;
  mode: BracketPinMode;
  slotIndex?: number;
  targetRound?: number;
}

export interface BracketCustomConfig {
  poolSize: number;
  defaultPodSize: BracketPodSize;
  roundRules: Record<number, BracketRoundRule>;
  scoringMode: BracketScoringMode;
  pinnedSlots: BracketPinnedSlot[];
}

export interface BracketCustomPreset {
  id: string;
  name: string;
  createdAt: string;
  seedMode: BracketSeedMode;
  filterType: SwitchType | 'all';
  filterSound: SoundProfile | 'all';
  blindMode: boolean;
  modPolicy: BracketModPolicy;
  config: BracketCustomConfig;
}

export interface ScoreCriteria {
  sound: number;
  feel: number;
  return: number;
}

export interface BracketMatchRoute {
  nextMatchId: string;
  nextSlotIndex: number;
}

export interface BracketContender {
  entryId: string;
  switchId: string;
  seed: number;
  modsOverride: ModRackState | null;
  pinMode?: BracketPinMode;
}

export interface BracketMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  slotIds: Array<string | null>;
  slotA: string | null;
  slotB: string | null;
  advancersCount: BracketAdvancers;
  winnerIds: string[];
  winnerId: string | null;
  isBye?: boolean;
  isPreSeeded?: boolean;
  nextRoutes?: BracketMatchRoute[];
  nextMatchId: string | null;
  nextSlot: 'a' | 'b' | null;
  revealed: boolean;
  scores?: Record<string, ScoreCriteria>;
  seriesWins?: Record<string, number>;
  seriesRound?: number;
}

export interface BracketPickRecord {
  kind?: 'match' | 'series-game';
  matchId: string;
  roundIndex: number;
  winnerId: string;
  winnerIds?: string[];
  loserId: string;
  loserIds?: string[];
  blindAtPick: boolean;
  prevSeriesWins?: Record<string, number>;
  prevSeriesRound?: number;
  prevScores?: Record<string, ScoreCriteria>;
}

export interface BracketState {
  version: 1;
  formatMode?: BracketFormatMode;
  size: BracketSize;
  scoringMode?: BracketScoringMode;
  totalRounds?: number;
  roundLabels?: string[];
  seedMode: BracketSeedMode;
  filterType: SwitchType | 'all';
  filterSound: SoundProfile | 'all';
  blindMode: boolean;
  modPolicy: BracketModPolicy;
  contenders: BracketContender[];
  matches: BracketMatch[];
  history: BracketPickRecord[];
  activeMatchId: string | null;
  completed: boolean;
}

export interface BracketUpset {
  matchId: string;
  roundLabel: string;
  winnerId: string;
  loserId: string;
  winnerRating: number;
  loserRating: number;
  winnerTier: string;
  loserTier: string;
  reason: 'rating' | 'tier' | 'both';
}

export interface BracketSummary {
  winnerId: string;
  runnerUpId: string;
  totalMatches: number;
  totalByes: number;
  upsets: BracketUpset[];
}

export interface BracketWinnerRecord {
  switchId: string;
  name: string;
  brand: string;
  size: BracketSize;
  blindMode: boolean;
  wonAt: string;
  wins: number;
  runnerUpName?: string;
}
