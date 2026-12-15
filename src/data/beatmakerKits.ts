import type { KeyRole } from '../audio/acousticEngine';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { PLAYGROUND_MOD_TASTERS } from './surpriseModPool';
export {
  STARTER_GROOVES, MIN_BEATMAKER_STEPS, MAX_BEATMAKER_STEPS,
  createEmptyPattern, resizePattern, duplicateBarInPattern, type GroovePattern,
} from './beatmakerGrooves';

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
  id: t.id, name: t.name, mods: t.mods,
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
  {
    id: 'pe-marble-trap',
    name: 'PE Marble Trap Kit',
    description: '6-pad glossy PE foam raindrop snares, rapid Box White trap hats, and deep SA 808.',
    padCount: 6,
    pads: [
      { drumRole: 'SA 808 Boom', preferMatchers: ['oil king', 'obsidian', 'ink', 'black'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'space', pitchOffset: 0.7, gainBoost: 1.35 },
      { drumRole: 'Trap Tick Hat', preferMatchers: ['box white', 'box pink', 'jade'], preferType: 'clicky', flavorId: 'taster-pe-marbly', keyRole: 'alpha', pitchOffset: 1.38, gainBoost: 0.92 },
      { drumRole: 'Marble Pop Snare', preferMatchers: ['cream', 'vertex', 'hmx', 'alpaca'], preferType: 'linear', flavorId: 'taster-pe-marbly', keyRole: 'modifier', pitchOffset: 1.08, gainBoost: 1.2 },
      { drumRole: 'High Glass Tom', preferMatchers: ['tangerine', 'aqua king', 'tealios'], preferType: 'linear', flavorId: 'taster-pe-marbly', keyRole: 'alpha', pitchOffset: 1.18, gainBoost: 1.02 },
      { drumRole: 'Clap Snap', preferMatchers: ['box navy', 'zealios', 'panda'], preferType: 'tactile', flavorId: 'taster-alu-clack', keyRole: 'modifier', pitchOffset: 1.14, gainBoost: 1.12 },
      { drumRole: 'Sub Perc', preferMatchers: ['boba u4', 'silent', 'dolphin'], preferType: 'silent', flavorId: 'taster-sub-thock', keyRole: 'alpha', pitchOffset: 0.9, gainBoost: 0.95 },
    ],
  },
  {
    id: 'vintage-jazz-kit',
    name: 'Vintage Typewriter Jazz',
    description: '5-pad warm MT3/FR4 organic thump, crisp ride ping, and soft brush ghost notes.',
    padCount: 5,
    pads: [
      { drumRole: 'Warm Kick', preferMatchers: ['mx black', 'vintage', 'milky', 'yellow'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'space', pitchOffset: 0.82, gainBoost: 1.16 },
      { drumRole: 'Ride Ping', preferMatchers: ['box white', 'cherry blue', 'click'], preferType: 'clicky', flavorId: 'taster-stock', keyRole: 'alpha', pitchOffset: 1.25, gainBoost: 0.86 },
      { drumRole: 'Cross-Stick Snare', preferMatchers: ['holy panda', 'boba u4t', 'brown'], preferType: 'tactile', flavorId: 'taster-alu-clack', keyRole: 'modifier', pitchOffset: 1.06, gainBoost: 1.1 },
      { drumRole: 'Woodblock Tom', preferMatchers: ['cream', 'novelkeys', 'alpaca'], preferType: 'linear', flavorId: 'taster-pe-marbly', keyRole: 'alpha', pitchOffset: 0.98, gainBoost: 1.04 },
      { drumRole: 'Soft Brush', preferMatchers: ['silent', 'sakurios', 'boba u4'], preferType: 'silent', flavorId: 'taster-whisper', keyRole: 'alpha', pitchOffset: 1.0, gainBoost: 0.92 },
    ],
  },
  {
    id: 'stealth-lofi-kit',
    name: 'Midnight Stealth Lo-Fi',
    description: '4-pad Sorbothane + Loob-3G late-night damped percussion for gentle mellow grooves.',
    padCount: 4,
    pads: [
      { drumRole: 'Pillow Kick', preferMatchers: ['boba u4', 'silent', 'dolphin', 'alpacas'], preferType: 'silent', flavorId: 'taster-whisper', keyRole: 'space', pitchOffset: 0.74, gainBoost: 1.3 },
      { drumRole: 'Damped Snare', preferMatchers: ['silent', 'topre', 'u4t', 'brown'], preferType: 'tactile', flavorId: 'taster-whisper', keyRole: 'modifier', pitchOffset: 1.02, gainBoost: 1.18 },
      { drumRole: 'Soft Shaker Hat', preferMatchers: ['red', 'milky', 'yellow', 'linear'], preferType: 'linear', flavorId: 'taster-whisper', keyRole: 'alpha', pitchOffset: 1.24, gainBoost: 0.92 },
      { drumRole: 'Warm Felt Tom', preferMatchers: ['oil king', 'ink', 'black'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'alpha', pitchOffset: 0.92, gainBoost: 1.08 },
    ],
  },
  {
    id: 'brass-chaos-kit',
    name: 'Industrial Brass Chaos',
    description: '6-pad rattle-stab, heavy brass-plate clank, and click-bar metallic percussion.',
    padCount: 6,
    pads: [
      { drumRole: 'Anvil Kick', preferMatchers: ['ink', 'black', 'oil king', 'u4t'], preferType: 'linear', flavorId: 'taster-chaos', keyRole: 'space', pitchOffset: 0.76, gainBoost: 1.3 },
      { drumRole: 'Clang Hat', preferMatchers: ['box navy', 'box jade', 'mx green'], preferType: 'clicky', flavorId: 'taster-chaos', keyRole: 'alpha', pitchOffset: 1.3, gainBoost: 1.0 },
      { drumRole: 'Rattle Stab Snare', preferMatchers: ['zealios', 'holy panda', 'click'], preferType: 'tactile', flavorId: 'taster-chaos', keyRole: 'modifier', pitchOffset: 1.04, gainBoost: 1.24 },
      { drumRole: 'Brass Plate Tom', preferMatchers: ['mx black', 'cream', 'clack'], preferType: 'linear', flavorId: 'taster-alu-clack', keyRole: 'alpha', pitchOffset: 0.94, gainBoost: 1.1 },
      { drumRole: 'High Ping Rim', preferMatchers: ['box white', 'mx blue'], preferType: 'clicky', flavorId: 'taster-alu-clack', keyRole: 'modifier', pitchOffset: 1.22, gainBoost: 1.05 },
      { drumRole: 'Airy Ghost', preferMatchers: ['tangerine', 'silver', 'red'], preferType: 'linear', flavorId: 'taster-stock', keyRole: 'alpha', pitchOffset: 1.1, gainBoost: 0.9 },
    ],
  },
  {
    id: 'linear-synthwave',
    name: 'Linear Synthwave 84',
    description: '6-pad tight O-ring gated snares, punchy POM kick, and bright retro-electro toms.',
    padCount: 6,
    pads: [
      { drumRole: 'Punch Kick', preferMatchers: ['oil king', 'tangerine', 'obsidian', 'black'], preferType: 'linear', flavorId: 'taster-sub-thock', keyRole: 'space', pitchOffset: 0.78, gainBoost: 1.28 },
      { drumRole: 'Laser Hat', preferMatchers: ['box white', 'silver', 'speed', 'jade'], preferType: 'clicky', flavorId: 'taster-alu-clack', keyRole: 'alpha', pitchOffset: 1.34, gainBoost: 0.94 },
      { drumRole: 'Gated Alu Snare', preferMatchers: ['aqua king', 'tealios', 'alpaca'], preferType: 'linear', flavorId: 'taster-alu-clack', keyRole: 'modifier', pitchOffset: 1.06, gainBoost: 1.2 },
      { drumRole: 'Synth Tom High', preferMatchers: ['cream', 'hmx', 'vertex'], preferType: 'linear', flavorId: 'taster-pe-marbly', keyRole: 'alpha', pitchOffset: 1.16, gainBoost: 1.04 },
      { drumRole: 'Synth Tom Low', preferMatchers: ['milky yellow', 'ink', 'yellow'], preferType: 'linear', flavorId: 'taster-pe-marbly', keyRole: 'modifier', pitchOffset: 0.88, gainBoost: 1.08 },
      { drumRole: 'Neon Rim', preferMatchers: ['holy panda', 'u4t', 'brown'], preferType: 'tactile', flavorId: 'taster-stock', keyRole: 'alpha', pitchOffset: 1.2, gainBoost: 0.96 },
    ],
  },
];

function findBestMatch(switches: SwitchProfile[], matchers: string[], preferType: SwitchProfile['type'], usedIds: Set<string>): SwitchProfile {
  for (const term of matchers) {
    const found = switches.find((sw) => !usedIds.has(sw.id) && sw.name.toLowerCase().includes(term));
    if (found) return found;
  }
  return switches.find((sw) => !usedIds.has(sw.id) && sw.type === preferType)
    || switches.find((sw) => !usedIds.has(sw.id))
    || switches[0];
}

export function resolveKitPads(kit: BeatmakerKitPreset, switches: SwitchProfile[]): BeatmakerPadConfig[] {
  const used = new Set<string>();
  return kit.pads.map((def, idx) => {
    const sw = findBestMatch(switches, def.preferMatchers, def.preferType, used);
    used.add(sw.id);
    return {
      slot: idx + 1, label: `Pad ${idx + 1}`, drumRole: def.drumRole, switchId: sw.id,
      flavorId: def.flavorId, keyRole: def.keyRole, pitchOffset: def.pitchOffset,
      gainBoost: def.gainBoost, accentHex: BEATMAKER_ACCENTS[idx % BEATMAKER_ACCENTS.length],
    };
  });
}
