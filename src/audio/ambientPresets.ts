export type AmbientThemeId =
  | 'off'
  | 'rainy-study'
  | 'library-hall'
  | 'lofi-cafe'
  | 'fireplace-cabin'
  | 'synth-late-night'
  | 'ocean-porch'
  | 'office-murmur'
  | 'thunderstorm';

export interface AmbientThemeMeta {
  id: AmbientThemeId;
  label: string;
  shortLabel: string;
  noiseFloorDba: number;
  summary: string;
}

export const AMBIENT_THEMES: AmbientThemeMeta[] = [
  { id: 'off', label: 'Isolated Studio Mic', shortLabel: 'Studio Off', noiseFloorDba: 22, summary: 'Zero room bed — pure close-mic switch & board acoustics.' },
  { id: 'rainy-study', label: 'Midnight Rainy Study', shortLabel: 'Midnight Study', noiseFloorDba: 36, summary: 'Soft midnight window rain + quiet room tone (~36 dBA).' },
  { id: 'library-hall', label: 'Quiet Reading Library', shortLabel: 'Quiet Library', noiseFloorDba: 33, summary: 'Hushed hall air + distant soft page-turn rustles (~33 dBA).' },
  { id: 'lofi-cafe', label: 'Late-Night Rainy Lo-Fi Café', shortLabel: 'Rainy Café', noiseFloorDba: 44, summary: 'Rain on glass + warm algorithmic Rhodes chords + café air.' },
  { id: 'fireplace-cabin', label: 'Fireside Timber Cabin', shortLabel: 'Fireplace', noiseFloorDba: 40, summary: 'Cozy hearth warmth + procedural wood crackles & ember pops.' },
  { id: 'synth-late-night', label: 'Late-Night Analog Synth Room', shortLabel: 'Analog Synth', noiseFloorDba: 42, summary: 'Warm detuned analog pad swells + gentle tape air (~42 dBA).' },
  { id: 'ocean-porch', label: 'Coastal Ocean Porch', shortLabel: 'Ocean Surf', noiseFloorDba: 45, summary: 'Slow rolling surf LFO swells + coastal breeze (~45 dBA).' },
  { id: 'office-murmur', label: 'Open Office Room Tone', shortLabel: 'Open Office', noiseFloorDba: 48, summary: 'Procedural HVAC hum + distant speech-band murmur (~48 dBA).' },
  { id: 'thunderstorm', label: 'Heavy Distant Thunderstorm', shortLabel: 'Thunderstorm', noiseFloorDba: 51, summary: 'Steady downpour + deep rolling distant thunder (~51 dBA).' },
];

export const LOFI_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
  [220.0, 261.63, 329.63, 392.0, 493.88],  // Am9
  [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
  [196.0, 246.94, 293.66, 329.63, 392.0],  // G6
];

export const SYNTH_PAD_CHORDS: number[][] = [
  [130.81, 196.0, 246.94, 293.66], // Cmaj9 low
  [110.0, 164.81, 196.0, 246.94],  // Am9 low
  [87.31, 130.81, 174.61, 220.0],  // Fmaj7 low
  [98.0, 146.83, 196.0, 246.94],   // G6sus low
];

export function createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0; let b1 = 0; let b2 = 0; let b3 = 0; let b4 = 0; let b5 = 0; let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }
  }
  return buf;
}
