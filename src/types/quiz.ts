import type { ModRackState } from './acoustic';
import type { SoundProfile, SwitchProfile, SwitchType } from './switchCore';

export interface QuizAnswers {
  soundGoal: SoundProfile | 'any';
  feelType: SwitchType | 'any';
  weightClass: 'feather' | 'light' | 'medium' | 'heavy' | 'any';
  travelStyle: 'short-pole' | 'standard' | 'speed' | 'any';
  sessionUse: 'marathon' | 'burst-gaming' | 'precision-cadence' | 'mixed-work';
  materialPref: 'nylon' | 'balanced' | 'long-pole' | 'any';
  boardContext: 'flex-gasket' | 'balanced-fr4' | 'rigid-top' | 'unknown-stock';
  environment: 'office' | 'studio' | 'streamer' | 'gaming';
  modPreference: 'stock' | 'light-tune' | 'mod-friendly';
  budgetStance: 'budget' | 'balanced' | 'no-limit' | 'any';
}

export interface QuizMatch {
  switchProfile: SwitchProfile;
  score: number;
  reasons: string[];
  badge?: string;
  suggestedModName?: string;
  suggestedMods?: Partial<ModRackState>;
}

export interface QuizRecommendationSet {
  bestMatches: QuizMatch[];
  valuePicks: QuizMatch[];
  wackyPicks: QuizMatch[];
}

export interface ModShowcaseOption {
  id: string;
  name: string;
  tagline: string;
  soundCharacter: string;
  difficulty: 'Zero Prep' | 'Easy Mod' | 'Full Build';
  mods: ModRackState;
  buildTips: string[];
  recommendedForGoal: boolean;
}
