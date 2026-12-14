import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from './switches';
import type { QuizStepDef } from './quizStepsPart1';

export const QUIZ_STEPS_PART3: QuizStepDef[] = [
  {
    key: 'environment',
    shortLabel: '05 Room',
    title: '05. Where will this keyboard live?',
    subtitle: 'Matches loudness and metallic ping control to your room and microphone setup.',
    options: [
      { value: 'studio', label: 'Solo Desk / Home Studio', detail: 'Full acoustic freedom to enjoy rich thock, clack, or clicks.', previewSwitchId: 'gateron-oil-king', previewMode: 'burst' },
      { value: 'office', label: 'Shared Office / Late Night', detail: 'Filters out loud clickers and prioritizes dampened quiet builds.', previewSwitchId: 'gazzew-boba-u4-silent', previewMode: 'burst' },
      { value: 'streamer', label: 'Open Mic / Calls', detail: 'Favors low-ping, warm switches that won’t pierce noise gates.', previewSwitchId: 'ws-morandi', previewMods: { ...DEFAULT_MOD_RACK, lube205g0: 85, caseFoam: 85 }, previewMode: 'burst' },
      { value: 'gaming', label: 'Competitive Gaming', detail: 'Prioritizes fast 2.0mm linear actuation and crisp snap return.', previewSwitchId: 'hmx-xinhai', previewMode: 'burst' },
    ],
  },
  {
    key: 'modPreference',
    shortLabel: '06 Modding',
    title: '06. How hands-on do you want to be with mods?',
    subtitle: 'After choosing your switch next, you can audition and pick your favorite mod configuration.',
    options: [
      { value: 'stock', label: 'Zero-Prep Stock', detail: 'Ready straight out of the box with clean factory lubrication.', previewSwitchId: 'gateron-oil-king', previewMods: BUILT_IN_MOD_PRESETS[0].mods, previewMode: 'burst' },
      { value: 'light-tune', label: 'Quick Case & Tape Tune', detail: 'No switch disassembly—just case foam, tape mod, and plate choice.', previewSwitchId: 'gateron-milky-yellow-pro', previewMods: { ...DEFAULT_MOD_RACK, tapeMod: 2, caseFoam: 70, plateMaterial: 'fr4' }, previewMode: 'burst' },
      { value: 'mod-friendly', label: 'Full Custom Modding', detail: 'Hand-lube with Krytox 205g0, film housings, and add PE foam.', previewSwitchId: 'cherry-mx-black-hyperglide', previewMods: BUILT_IN_MOD_PRESETS[1].mods, previewMode: 'burst' },
    ],
  },
];
