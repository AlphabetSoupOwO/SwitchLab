export type AmbientThemeId = 'off' | 'lofi-cafe' | 'office-murmur' | 'rainy-study';

export interface AmbientThemeMeta {
  id: AmbientThemeId;
  label: string;
  shortLabel: string;
  noiseFloorDba: number;
  summary: string;
}

export const AMBIENT_THEMES: AmbientThemeMeta[] = [
  { id: 'off', label: 'Isolated Studio Mic', shortLabel: 'Studio Off', noiseFloorDba: 22, summary: 'Zero room bed — pure close-mic switch & board acoustics.' },
  { id: 'lofi-cafe', label: 'Late-Night Rainy Lo-Fi Café', shortLabel: 'Rainy Café', noiseFloorDba: 44, summary: 'Procedural rain on glass + warm algorithmic Rhodes chords + café air.' },
  { id: 'office-murmur', label: 'Open Office Room Tone', shortLabel: 'Open Office', noiseFloorDba: 48, summary: 'Procedural HVAC hum + distant speech-band murmur to test silent builds.' },
  { id: 'rainy-study', label: 'Midnight Rainy Study', shortLabel: 'Midnight Study', noiseFloorDba: 36, summary: 'Soft midnight window rain + quiet room tone (~36 dBA noise floor).' },
];

export const LOFI_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
  [220.0, 261.63, 329.63, 392.0, 493.88],  // Am9
  [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
  [196.0, 246.94, 293.66, 329.63, 392.0],  // G6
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
