import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from './switches';
import type { QuizStepDef } from './quizStepsPart1';

export const QUIZ_STEPS_PART3: QuizStepDef[] = [
  {
    key: 'materialPref',
    shortLabel: '06 Material',
    title: '06. Which housing & stem polymer character appeals most?',
    subtitle: 'Plastics shape pitch: Nylon deepens lows, Polycarbonate softens, and Long-Pole POM snaps loud.',
    options: [
      { value: 'nylon', label: 'Warm All-Nylon', detail: 'Dense PA66 nylon absorbs harsh treble for warm, muted bass.', previewSwitchId: 'gateron-oil-king', previewMode: 'key' },
      { value: 'balanced', label: 'PC Top + Nylon Blend', detail: 'Clear polycarbonate top balances crisp clack with warm body.', previewSwitchId: 'gateron-milky-yellow-pro', previewMode: 'key' },
      { value: 'long-pole', label: 'Long-Pole POM / LY', detail: 'Extended center pole strikes early for focused, loud clack.', previewSwitchId: 'novelkeys-cream', previewMode: 'key' },
      { value: 'any', label: 'Best Match Overall', detail: 'Let acoustic scoring decide the optimal material blend.', previewSwitchId: 'ws-morandi', previewMode: 'key' },
    ],
  },
  {
    key: 'boardContext',
    shortLabel: '07 Board',
    title: '07. What keyboard case & plate are you putting these into?',
    subtitle: 'Plate stiffness and case fill dramatically alter how bright or deep a switch sounds.',
    options: [
      { value: 'flex-gasket', label: 'Soft Gasket + PC / POM + Foam', detail: 'Bouncy mount & soft plate already warm up treble—pairs great with snappy stems.', previewSwitchId: 'hmx-xinhai', previewMods: BUILT_IN_MOD_PRESETS[1].mods, previewMode: 'burst' },
      { value: 'balanced-fr4', label: 'FR4 / Aluminum Daily Board', detail: 'Clean middle-ground stiffness that lets a switch’s natural character shine.', previewSwitchId: 'ws-morandi', previewMods: { ...DEFAULT_MOD_RACK, plateMaterial: 'fr4', caseFoam: 55 }, previewMode: 'burst' },
      { value: 'rigid-top', label: 'Stiff Top / Tray / Brass No-Foam', detail: 'Rigid resonant chassis needs warm housings or clean factory lube to avoid harshness.', previewSwitchId: 'gateron-oil-king', previewMods: BUILT_IN_MOD_PRESETS[3].mods, previewMode: 'burst' },
      { value: 'unknown-stock', label: 'Prebuilt / Hotswap Daily Kit', detail: 'Standard hotswap PCB—favors clean 5-pin stability and reliable factory tuning.', previewSwitchId: 'gateron-milky-yellow-pro', previewMods: BUILT_IN_MOD_PRESETS[0].mods, previewMode: 'burst' },
    ],
  },
  {
    key: 'environment',
    shortLabel: '08 Room',
    title: '08. Where will this keyboard live?',
    subtitle: 'Matches loudness and metallic ping control to your room and microphone setup.',
    options: [
      { value: 'studio', label: 'Solo Desk / Home Studio', detail: 'Full acoustic freedom to enjoy rich thock, clack, or clicks.', previewSwitchId: 'gateron-oil-king', previewMode: 'burst' },
      { value: 'office', label: 'Shared Office / Late Night', detail: 'Filters out loud clickers and prioritizes dampened quiet builds.', previewSwitchId: 'gazzew-boba-u4-silent', previewMode: 'burst' },
      { value: 'streamer', label: 'Open Mic / Calls', detail: 'Favors low-ping, warm switches that won’t pierce noise gates.', previewSwitchId: 'ws-morandi', previewMods: { ...DEFAULT_MOD_RACK, lube205g0: 85, caseFoam: 85 }, previewMode: 'burst' },
      { value: 'gaming', label: 'Competitive Gaming', detail: 'Prioritizes fast linear actuation and crisp snap return.', previewSwitchId: 'hmx-xinhai', previewMode: 'burst' },
    ],
  },
];
