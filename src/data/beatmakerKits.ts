import type { KeyRole } from '../audio/acousticEngine';
import { PLAYGROUND_MOD_TASTERS } from './surpriseModPool';
import type { ModRackState, SwitchProfile } from '../types/switch';

export interface BeatmakerPadConfig {
  slot: number; // 1..6
  label: string;
  drumRole: string;
  switchId: string;
  flavorId: string;
  keyRole: KeyRole;
  pitchOffset: number;
  gainBoost: number;
  accentHex: string;
}

export interface BeatmakerKitPreset {
  id: string;
  name: string;
  description: string;
  padCount: 4 | 5 | 6;
  pads: Array<{
    drumRole: string;
    preferMatchers: string[];
    preferType: SwitchProfile['type'];
    flavorId: string;
    keyRole: KeyRole;
    pitchOffset: number;
    gainBoost: number;
  }>;
}

export const BEATMAKER_ACCENTS = ['#F59E0B', '#06B6D4', '#E11D48', '#10B981', '#6366F1', '#D97706'];

export const BEATMAKER_FLAVORS: Array<{ id: string; name: string; mods: ModRackState }> = PLAYGROUND_MOD_TASTERS.map((t) => ({
  id: t.id,
  name: t.name,
  mods: t.mods,
}));

export const BEATMAKER_KITS: BeatmakerKitPreset[] = [
  {
    id: 'thock-clack-kit',
    name: 'Thock & Clack Drumkit',
    description: '138Hz deep thock spacebar Kick, Box Jade click Hat, and Wacky Brass Cannon Snare.',
    padCount: 6,
    pads: [
      { drumRole: 'Kick (Deep Spacebar)', preferMatchers: ['boba u4t', 'oil king', 'ink black', 'cream'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'space', pitchOffset: 0.78, gainBoost: 1.25 },
      { drumRole: 'Closed Hat (Click)', preferMatchers: ['box jade', 'box white', 'mx blue', 'click'], preferType: 'clicky', flavorId: 'taster-alu-clack', keyRole: 'alpha', pitchOffset: 1.22, gainBoost: 0.95 },
      { drumRole: 'Snare (Brass Cannon)', preferMatchers: ['holy panda', 'zealios', 'tactile', 'u4t'], preferType: 'tactile', flavorId: 'taster-chaos', keyRole: 'modifier', pitchOffset: 1.04, gainBoost: 1.18 },
      { drumRole: 'Marbly Tom', preferMatchers: ['alpaca', 'milky yellow', 'oil king', 'creamy'], preferType: 'linear', flavorId: 'taster-pe-marbly', keyRole: 'alpha', pitchOffset: 0.96, gainBoost: 1.05 },
      { drumRole: 'Rimshot Clack', preferMatchers: ['mx black', 'cherry', 'tangerine', 'clack'], preferType: 'linear', flavorId: 'taster-alu-clack', keyRole: 'modifier', pitchOffset: 1.15, gainBoost: 1.0 },
      { drumRole: 'Ghost Whisper', preferMatchers: ['silent', 'boba u4', 'dolphin', 'sakurios'], preferType: 'silent', flavorId: 'taster-whisper', keyRole: 'alpha', pitchOffset: 1.0, gainBoost: 0.9 },
    ],
  },
  {
    id: 'sub-808-kit',
    name: 'Sub-Bass 808 Thock',
    description: '4-pad heavy PP/SA sub-thock percussion tuned for lo-fi finger-drumming.',
    padCount: 4,
    pads: [
      { drumRole: '808 Sub Kick', preferMatchers: ['oil king', 'ink', 'black', 'u4t'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'space', pitchOffset: 0.72, gainBoost: 1.32 },
      { drumRole: 'PE Pop Snare', preferMatchers: ['cream', 'panda', 'banana', 'jade'], preferType: 'tactile', flavorId: 'taster-pe-marbly', keyRole: 'modifier', pitchOffset: 1.05, gainBoost: 1.15 },
      { drumRole: 'Crisp Hat', preferMatchers: ['box jade', 'mx blue', 'white'], preferType: 'clicky', flavorId: 'taster-stock', keyRole: 'alpha', pitchOffset: 1.28, gainBoost: 0.88 },
      { drumRole: 'Low Floor Tom', preferMatchers: ['milky', 'yellow', 'boba'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'modifier', pitchOffset: 0.88, gainBoost: 1.1 },
    ],
  },
  {
    id: 'click-perc-kit',
    name: 'Clicky Percussion Lab',
    description: '5-pad crisp click-bar, rattle-stab, and brass plate transient kit.',
    padCount: 5,
    pads: [
      { drumRole: 'Brass Kick', preferMatchers: ['u4t', 'oil king', 'mx black'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'space', pitchOffset: 0.8, gainBoost: 1.2 },
      { drumRole: 'Click Jacket Snare', preferMatchers: ['box jade', 'box navy', 'mx blue'], preferType: 'clicky', flavorId: 'taster-chaos', keyRole: 'modifier', pitchOffset: 1.0, gainBoost: 1.18 },
      { drumRole: 'Tick Hat', preferMatchers: ['box white', 'sherbet', 'click'], preferType: 'clicky', flavorId: 'taster-alu-clack', keyRole: 'alpha', pitchOffset: 1.32, gainBoost: 0.9 },
      { drumRole: 'Alu Rim', preferMatchers: ['holy panda', 'zealios', 'brown'], preferType: 'tactile', flavorId: 'taster-alu-clack', keyRole: 'alpha', pitchOffset: 1.12, gainBoost: 1.0 },
      { drumRole: 'Muted Brush', preferMatchers: ['silent', 'u4'], preferType: 'silent', flavorId: 'taster-whisper', keyRole: 'alpha', pitchOffset: 1.05, gainBoost: 1.0 },
    ],
  },
];

export interface GroovePattern {
  id: string;
  name: string;
  bpm: number;
  steps: number[][]; // [padIndex][step 0..15] -> 0 or 1
}

export const STARTER_GROOVES: GroovePattern[] = [
  {
    id: 'boom-bap',
    name: 'Lo-Fi Boom Bap',
    bpm: 92,
    steps: [
      [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0], // Kick
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1], // Hat
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], // Snare
      [0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], // Tom
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0], // Rim
      [0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], // Ghost
    ],
  },
  {
    id: 'four-floor',
    name: 'Four-on-the-Floor',
    bpm: 118,
    steps: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0],
      [0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
    ],
  },
  {
    id: 'breakbeat',
    name: 'Syncopated Break',
    bpm: 132,
    steps: [
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1],
      [0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
];

function findBestMatch(switches: SwitchProfile[], matchers: string[], preferType: SwitchProfile['type'], usedIds: Set<string>): SwitchProfile {
  for (const term of matchers) {
    const found = switches.find((sw) => !usedIds.has(sw.id) && sw.name.toLowerCase().includes(term));
    if (found) return found;
  }
  const byType = switches.find((sw) => !usedIds.has(sw.id) && sw.type === preferType);
  if (byType) return byType;
  return switches.find((sw) => !usedIds.has(sw.id)) || switches[0];
}

export function resolveKitPads(kit: BeatmakerKitPreset, switches: SwitchProfile[]): BeatmakerPadConfig[] {
  const used = new Set<string>();
  return kit.pads.map((def, idx) => {
    const sw = findBestMatch(switches, def.preferMatchers, def.preferType, used);
    used.add(sw.id);
    return {
      slot: idx + 1,
      label: `Pad ${idx + 1}`,
      drumRole: def.drumRole,
      switchId: sw.id,
      flavorId: def.flavorId,
      keyRole: def.keyRole,
      pitchOffset: def.pitchOffset,
      gainBoost: def.gainBoost,
      accentHex: BEATMAKER_ACCENTS[idx % BEATMAKER_ACCENTS.length],
    };
  });
}
