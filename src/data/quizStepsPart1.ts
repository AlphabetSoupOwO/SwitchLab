import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from './switches';
import type { ModRackState, QuizAnswers } from '../types/switch';

export const DEFAULT_ANSWERS: QuizAnswers = {
  soundGoal: 'thock',
  feelType: 'linear',
  weightClass: 'medium',
  travelStyle: 'any',
  sessionUse: 'mixed-work',
  materialPref: 'any',
  boardContext: 'balanced-fr4',
  environment: 'studio',
  modPreference: 'mod-friendly',
  budgetStance: 'any',
};

export interface QuizOptionDef {
  value: string;
  label: string;
  detail: string;
  previewSwitchId: string;
  previewMods?: Partial<ModRackState>;
  previewMode?: 'key' | 'burst';
}

export interface QuizStepDef {
  key: keyof QuizAnswers;
  shortLabel: string;
  title: string;
  subtitle: string;
  options: QuizOptionDef[];
}

export const QUIZ_STEPS_PART1: QuizStepDef[] = [
  {
    key: 'soundGoal',
    shortLabel: '01 Sound',
    title: '01. What sound signature do you enjoy hearing?',
    subtitle: 'Click any card or Hear button to audition how each acoustic profile actually sounds.',
    options: [
      { value: 'thock', label: 'Deep Thock', detail: 'Warm, low-pitched bass body resonance below 240 Hz.', previewSwitchId: 'gateron-oil-king', previewMods: BUILT_IN_MOD_PRESETS[2].mods, previewMode: 'burst' },
      { value: 'clack', label: 'Crisp Clack', detail: 'Focused, articulate mid-high wood and ABS snap.', previewSwitchId: 'cherry-mx-black-hyperglide', previewMods: BUILT_IN_MOD_PRESETS[3].mods, previewMode: 'burst' },
      { value: 'marbly', label: 'Marbly Pop', detail: 'Bubbly 2.3 kHz raindrop pop over flexible PE foam.', previewSwitchId: 'akko-v3-cream-yellow-pro', previewMods: BUILT_IN_MOD_PRESETS[1].mods, previewMode: 'burst' },
      { value: 'creamy', label: 'Creamy Balanced', detail: 'Rounded, silky mid-range tone for comfortable all-day typing.', previewSwitchId: 'ws-morandi', previewMods: { ...DEFAULT_MOD_RACK, lube205g0: 80, tapeMod: 1, caseFoam: 65, plateMaterial: 'fr4' }, previewMode: 'burst' },
      { value: 'muted', label: 'Whisper Silent', detail: 'Silicone-dampened stems for quiet offices and libraries.', previewSwitchId: 'cherry-mx-red-silent', previewMods: { ...DEFAULT_MOD_RACK, caseFoam: 85, plateMaterial: 'polycarbonate' }, previewMode: 'burst' },
      { value: 'crisp', label: 'Click-Bar Snap', detail: 'Sharp mechanical click-bar snap on actuation and return.', previewSwitchId: 'kailh-box-jade', previewMods: DEFAULT_MOD_RACK, previewMode: 'burst' },
    ],
  },
  {
    key: 'feelType',
    shortLabel: '02 Feel',
    title: '02. Which keystroke force feel do you prefer?',
    subtitle: 'Compare the force-travel curve visuals and hear how each stem geometry engages.',
    options: [
      { value: 'linear', label: 'Smooth Linear', detail: 'Clean straight press from top to bottom with zero bump.', previewSwitchId: 'gateron-milky-yellow-pro', previewMode: 'key' },
      { value: 'tactile', label: 'Tactile Bump', detail: 'Noticeable physical feedback bump right before actuation.', previewSwitchId: 'gazzew-boba-u4t', previewMode: 'key' },
      { value: 'clicky', label: 'Audible Clicky', detail: 'Distinct tactile snap paired with a crisp acoustic click bar.', previewSwitchId: 'cherry-mx-blue', previewMode: 'key' },
      { value: 'any', label: 'Open to Anything', detail: 'Prioritize the sound profile I want over stem type.', previewSwitchId: 'hmx-xinhai', previewMode: 'burst' },
    ],
  },
];
