import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from './switches';
import type { QuizStepDef } from './quizStepsPart1';

export const QUIZ_STEPS_PART4: QuizStepDef[] = [
  {
    key: 'modPreference',
    shortLabel: '09 Modding',
    title: '09. How hands-on do you want to be with mods?',
    subtitle: 'Shapes switch readiness scoring and tailors your Part 2 build recipes.',
    options: [
      { value: 'stock', label: 'Zero-Prep Stock', detail: 'Ready straight out of the box with clean factory lubrication.', previewSwitchId: 'gateron-oil-king', previewMods: BUILT_IN_MOD_PRESETS[0].mods, previewMode: 'burst' },
      { value: 'light-tune', label: 'Quick Case & Tape Tune', detail: 'No switch disassembly—just case foam, tape mod, and plate choice.', previewSwitchId: 'gateron-milky-yellow-pro', previewMods: { ...DEFAULT_MOD_RACK, tapeMod: 2, caseFoam: 70, plateMaterial: 'fr4' }, previewMode: 'burst' },
      { value: 'mod-friendly', label: 'Full Custom Modding', detail: 'Hand-lube with Krytox 205g0, film housings, and tune springs.', previewSwitchId: 'cherry-mx-black-hyperglide', previewMods: BUILT_IN_MOD_PRESETS[1].mods, previewMode: 'burst' },
    ],
  },
  {
    key: 'budgetStance',
    shortLabel: '10 Value',
    title: '10. What price-to-performance tier are you targeting?',
    subtitle: 'Guides your top matches while we also surface high-value alternatives & calculated wildcards.',
    options: [
      { value: 'budget', label: 'Budget Value ($ – $$)', detail: 'Maximum sound & smoothness per switch without flagship premiums.', previewSwitchId: 'gateron-milky-yellow-pro', previewMode: 'burst' },
      { value: 'balanced', label: 'Sweet-Spot Mid-Range ($$ – $$$)', detail: 'Refined molds, factory lube, and boutique polymers at fair tiers.', previewSwitchId: 'ws-morandi', previewMode: 'burst' },
      { value: 'no-limit', label: 'Enthusiast / Boutique ($$$$ – $$$$$)', detail: 'Zero-compromise flagship molds, specialty housings, and prestige picks.', previewSwitchId: 'gateron-oil-king', previewMode: 'burst' },
      { value: 'any', label: 'Match Quality First', detail: 'Recommend the purest acoustic & feel fit regardless of cost tier.', previewSwitchId: 'gazzew-boba-u4t', previewMode: 'burst' },
    ],
  },
];
