import type { QuizStepDef } from './quizStepsPart1';

export const QUIZ_STEPS_PART2: QuizStepDef[] = [
  {
    key: 'weightClass',
    shortLabel: '03 Weight',
    title: '03. How heavy should the spring feel?',
    subtitle: 'Inspect the spring compression curve—lighter springs favor speed; heavier springs cushion bottom-out.',
    options: [
      { value: 'feather', label: 'Feather Light (≤ 52g)', detail: 'Zero-fatigue rapid presses for fast gaming and light hands.', previewSwitchId: 'cherry-mx-red-silent', previewMode: 'key' },
      { value: 'light', label: 'Nimble Light (53–59g)', detail: 'Effortless travel with snappy, responsive rebound.', previewSwitchId: 'akko-v3-cream-yellow-pro', previewMode: 'key' },
      { value: 'medium', label: 'Classic Medium (60–65g)', detail: 'Goldilocks resistance preventing typos during long typing.', previewSwitchId: 'gateron-oil-king', previewMode: 'key' },
      { value: 'heavy', label: 'Heavy Cushion (66g+)', detail: 'Firm spring pushback with authoritative bottom-out punch.', previewSwitchId: 'cherry-mx-black-hyperglide', previewMode: 'key' },
    ],
  },
  {
    key: 'materialPref',
    shortLabel: '04 Material',
    title: '04. Which housing & stem polymer character appeals most?',
    subtitle: 'Plastics shape pitch: Nylon deepens lows, Polycarbonate softens, and Long-Pole POM snaps loud.',
    options: [
      { value: 'nylon', label: 'Warm All-Nylon', detail: 'Dense PA66 nylon absorbs harsh treble for warm, muted bass.', previewSwitchId: 'gateron-oil-king', previewMode: 'key' },
      { value: 'balanced', label: 'PC Top + Nylon Blend', detail: 'Clear polycarbonate top balances crisp clack with warm body.', previewSwitchId: 'gateron-milky-yellow-pro', previewMode: 'key' },
      { value: 'long-pole', label: 'Long-Pole POM / LY', detail: 'Extended center pole strikes early for focused, loud clack.', previewSwitchId: 'novelkeys-cream', previewMode: 'key' },
      { value: 'any', label: 'Best Match Overall', detail: 'Let acoustic scoring decide the optimal material blend.', previewSwitchId: 'ws-morandi', previewMode: 'key' },
    ],
  },
];
