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
    key: 'travelStyle',
    shortLabel: '04 Travel',
    title: '04. How do you want keystroke travel & actuation to behave?',
    subtitle: 'Travel distance changes bottom-out punch: short-pole snaps early; full 4.0mm feels plush and classic.',
    options: [
      { value: 'short-pole', label: 'Snappy Long-Pole (≤ 3.6mm)', detail: 'Shorter total travel stops firmly on the center pole for crisp punch.', previewSwitchId: 'hmx-xinhai', previewMode: 'burst' },
      { value: 'standard', label: 'Full Classic Travel (3.8–4.0mm)', detail: 'Traditional deep stroke with generous post-actuation cushion.', previewSwitchId: 'gateron-oil-king', previewMode: 'burst' },
      { value: 'speed', label: 'Hair-Trigger Speed (≤ 1.6mm Act)', detail: 'Ultra-early actuation fires immediately on light finger taps.', previewSwitchId: 'akko-v3-cream-yellow-pro', previewMode: 'key' },
      { value: 'any', label: 'Flexible Travel', detail: 'Any travel geometry that maximizes sound and smoothness.', previewSwitchId: 'ws-morandi', previewMode: 'key' },
    ],
  },
  {
    key: 'sessionUse',
    shortLabel: '05 Workload',
    title: '05. What will you mostly do on this keyboard?',
    subtitle: 'Helps balance fatigue over 8-hour marathons against rapid actuation or typo resistance.',
    options: [
      { value: 'marathon', label: 'Long Writing & Coding', detail: 'Hours of continuous typing—prioritizes low fatigue & smooth comfort.', previewSwitchId: 'gateron-milky-yellow-pro', previewMode: 'burst' },
      { value: 'burst-gaming', label: 'Fast Gaming & Inputs', detail: 'Rapid taps, double-taps, and fast rebound return speed.', previewSwitchId: 'hmx-xinhai', previewMode: 'burst' },
      { value: 'precision-cadence', label: 'Deliberate Precision', detail: 'Firm control and clear feedback to eliminate accidental keystrokes.', previewSwitchId: 'gazzew-boba-u4t', previewMode: 'burst' },
      { value: 'mixed-work', label: 'Balanced All-Rounder', detail: 'Healthy mix of work, chat, browsing, and casual play.', previewSwitchId: 'ws-morandi', previewMode: 'burst' },
    ],
  },
];
