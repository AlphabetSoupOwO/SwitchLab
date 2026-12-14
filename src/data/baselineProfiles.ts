import { generateForceCurve } from './switchHelpers';
import type { BaselineId, SwitchProfile } from '../types/switch';

export interface BaselineReference {
  id: Exclude<BaselineId, 'none'>;
  name: string;
  shortName: string;
  bottomOutForce: number;
  totalTravel: number;
  pitchHz: number;
  loudnessScore: number; // 1 = whisper quiet, 5 = loud click
  feelType: 'linear' | 'tactile' | 'clicky' | 'silent';
  feelNote: string;
  audioProfile: SwitchProfile;
}

const makeRefSwitch = (
  id: string, name: string, type: 'linear' | 'tactile' | 'clicky' | 'silent',
  act: number, bot: number, preTravel: number, totalTravel: number,
  fundHz: number, botHz: number, clickPresence: number, decayMs: number
): SwitchProfile => ({
  id, name, brand: 'Baseline Reference', type, actuationForce: act, bottomOutForce: bot,
  preTravel, totalTravel,
  stemMaterial: 'Reference ABS/POM', topHousing: 'Standard', bottomHousing: 'Standard',
  springSpec: `${bot}g Reference`, factoryLubed: false, mountPins: '3-pin',
  soundProfile: type === 'clicky' ? 'crisp' : type === 'silent' ? 'muted' : 'clack',
  description: 'Reference keyboard baseline for relative comparison.',
  colors: { stem: '#94A3B8', topHousing: '#334155', bottomHousing: '#1E293B', housingOpacity: 0.9 },
  forceCurve: generateForceCurve(type, act, bot, preTravel, totalTravel),
  acousticSignature: { fundamentalHz: fundHz, clickHz: 3200, bottomOutHz: botHz, topOutHz: botHz + 450, decayMs, scratchFactor: 0.25, pingFactor: 0.2, clickPresence, thockBias: 0.2 },
  providers: [], sourceOrigin: 'curated',
});

export const FAMILIAR_BASELINES: BaselineReference[] = [
  {
    id: 'laptop',
    name: 'Laptop Keyboard (Scissor / Chiclet)',
    shortName: 'Laptop Keys',
    bottomOutForce: 48,
    totalTravel: 1.5,
    pitchHz: 360,
    loudnessScore: 1.5,
    feelType: 'tactile',
    feelNote: 'Very shallow travel with a crisp laptop snap.',
    audioProfile: makeRefSwitch('ref-laptop', 'Laptop Scissor Keys', 'silent', 42, 48, 0.8, 1.5, 360, 1650, 0.15, 22),
  },
  {
    id: 'membrane',
    name: 'Standard Office Keyboard (Membrane)',
    shortName: 'Office Membrane',
    bottomOutForce: 58,
    totalTravel: 3.6,
    pitchHz: 260,
    loudnessScore: 2,
    feelType: 'tactile',
    feelNote: 'Soft cushioned rubber-dome tap with muted sound.',
    audioProfile: makeRefSwitch('ref-membrane', 'Standard Office Membrane', 'silent', 48, 58, 1.8, 3.6, 260, 950, 0.08, 35),
  },
  {
    id: 'linear-gaming',
    name: 'Linear Gaming Keyboard (Smooth)',
    shortName: 'Linear Gaming',
    bottomOutForce: 58,
    totalTravel: 4.0,
    pitchHz: 310,
    loudnessScore: 3,
    feelType: 'linear',
    feelNote: 'Smooth up-and-down press with zero bump.',
    audioProfile: makeRefSwitch('ref-linear-gaming', 'Linear Gaming Reference', 'linear', 45, 58, 2.0, 4.0, 310, 1380, 0.05, 48),
  },
  {
    id: 'tactile-mech',
    name: 'Tactile Mechanical Keyboard (Bump)',
    shortName: 'Tactile Mech',
    bottomOutForce: 60,
    totalTravel: 4.0,
    pitchHz: 320,
    loudnessScore: 3.2,
    feelType: 'tactile',
    feelNote: 'Distinct mechanical bump halfway through each press.',
    audioProfile: makeRefSwitch('ref-tactile-mech', 'Tactile Mechanical Reference', 'tactile', 50, 60, 2.0, 4.0, 320, 1450, 0.28, 48),
  },
  {
    id: 'clicky-gaming',
    name: 'Clicky Gaming Keyboard (Loud Click)',
    shortName: 'Clicky Gaming',
    bottomOutForce: 62,
    totalTravel: 4.0,
    pitchHz: 420,
    loudnessScore: 5,
    feelType: 'clicky',
    feelNote: 'Sharp audible mechanical click — loud across rooms.',
    audioProfile: makeRefSwitch('ref-clicky-gaming', 'Clicky Gaming Reference', 'clicky', 52, 62, 2.2, 4.0, 420, 2600, 0.92, 58),
  },
  {
    id: 'silent-switches',
    name: 'Silent Switches (Dampened Quiet)',
    shortName: 'Silent Switches',
    bottomOutForce: 55,
    totalTravel: 3.7,
    pitchHz: 220,
    loudnessScore: 1.2,
    feelType: 'silent',
    feelNote: 'Silicone-padded cushion for whisper-quiet typing.',
    audioProfile: makeRefSwitch('ref-silent', 'Silent Dampened Reference', 'silent', 45, 55, 1.9, 3.7, 220, 720, 0.02, 28),
  },
  {
    id: 'low-profile',
    name: 'Low-Profile Mechanical Keyboard',
    shortName: 'Low-Profile',
    bottomOutForce: 50,
    totalTravel: 2.8,
    pitchHz: 340,
    loudnessScore: 2.6,
    feelType: 'linear',
    feelNote: 'Slimmer key travel between a laptop and full mechanical.',
    audioProfile: makeRefSwitch('ref-low-profile', 'Low-Profile Mechanical Reference', 'linear', 42, 50, 1.3, 2.8, 340, 1520, 0.12, 34),
  },
];

export function getBaselineRef(id: BaselineId): BaselineReference | null {
  if (id === 'none') return null;
  return FAMILIAR_BASELINES.find((b) => b.id === id) || null;
}
