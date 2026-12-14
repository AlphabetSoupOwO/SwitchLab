import type { ModRackState } from './acoustic';
import type { SoundProfile, SwitchProfile, SwitchType } from './switchCore';

export interface QuizAnswers {
  soundGoal: SoundProfile | 'any';
  feelType: SwitchType | 'any';
  weightClass: 'feather' | 'light' | 'medium' | 'heavy' | 'any';
  materialPref: 'nylon' | 'balanced' | 'long-pole' | 'any';
  environment: 'office' | 'studio' | 'streamer' | 'gaming';
  modPreference: 'stock' | 'light-tune' | 'mod-friendly';
}

export interface QuizMatch {
  switchProfile: SwitchProfile;
  score: number;
  reasons: string[];
  suggestedModName?: string;
  suggestedMods?: Partial<ModRackState>;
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
