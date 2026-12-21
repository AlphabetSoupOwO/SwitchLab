import type { ModRackState, SoundProfile, SwitchType } from './switch';

export type BracketSize = 4 | 8 | 16;
export type BracketSeedMode = 'random' | 'filter' | 'manual';
export type BracketModPolicy = 'locked' | 'per-contender';

export interface BracketContender {
  entryId: string;
  switchId: string;
  seed: number;
  modsOverride: ModRackState | null;
}

export interface BracketMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  slotA: string | null;
  slotB: string | null;
  winnerId: string | null;
  nextMatchId: string | null;
  nextSlot: 'a' | 'b' | null;
  revealed: boolean;
}

export interface BracketPickRecord {
  matchId: string;
  roundIndex: number;
  winnerId: string;
  loserId: string;
  blindAtPick: boolean;
}

export interface BracketState {
  version: 1;
  size: BracketSize;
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

