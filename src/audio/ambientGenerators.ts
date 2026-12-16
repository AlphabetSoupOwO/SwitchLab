import { LOFI_CHORDS, SYNTH_PAD_CHORDS, type AmbientThemeId } from './ambientPresets';

export interface AmbientGraphCollector {
  ctx: AudioContext;
  master: GainNode;
  noiseBuffer: AudioBuffer;
  isActive: (theme: AmbientThemeId) => boolean;
  trackSource: (src: AudioScheduledSourceNode) => void;
  trackNode: (node: AudioNode) => void;
}

export function triggerNoiseBurst(
  ctx: AudioContext,
  master: GainNode,
  noiseBuffer: AudioBuffer,
  freqHz: number,
  q: number,
  peakGain: number,
  attackSec: number,
  durSec: number,
  filterType: BiquadFilterType = 'bandpass'
) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freqHz;
  filter.Q.value = q;
  const g = ctx.createGain();
  const now = ctx.currentTime;
  g.gain.setValueAtTime(0.0005, now);
  g.gain.linearRampToValueAtTime(peakGain, now + attackSec);
  g.gain.exponentialRampToValueAtTime(0.0002, now + durSec);
  src.connect(filter).connect(g).connect(master);
  src.start(now, Math.random() * 2, durSec + 0.04);
}

export function scheduleRainOrChords(g: AmbientGraphCollector, theme: 'lofi-cafe' | 'rainy-study'): number {
  const withChords = theme === 'lofi-cafe';
  let step = 0;
  const triggerChord = () => {
    if (!withChords || !g.isActive(theme)) return;
    const now = g.ctx.currentTime;
    const chord = LOFI_CHORDS[step++ % LOFI_CHORDS.length];
    const lpf = g.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 1080;
    const gain = g.ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.75);
    lpf.connect(gain).connect(g.master);
    chord.forEach((hz, idx) => {
      const osc = g.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz * 0.5, now);
      osc.detune.value = (idx - 2) * 3.5;
      osc.connect(lpf);
      osc.start(now + idx * 0.024);
      osc.stop(now + 2.85);
    });
  };
  if (withChords) triggerChord();
  let tick = 0;
  return window.setInterval(() => {
    tick += 1;
    if (withChords && tick % 6 === 0) triggerChord();
    if (Math.random() <= 0.72) {
      triggerNoiseBurst(g.ctx, g.master, g.noiseBuffer, 1800 + Math.random() * 2600, 3.2, withChords ? 0.045 : 0.032, 0.015, 0.18);
    }
  }, 460);
}

export function scheduleSynthPad(g: AmbientGraphCollector): number {
  let step = 0;
  const triggerPad = () => {
    if (!g.isActive('synth-late-night')) return;
    const now = g.ctx.currentTime;
    const chord = SYNTH_PAD_CHORDS[step++ % SYNTH_PAD_CHORDS.length];
    const lpf = g.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 640;
    const gain = g.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 3.8);
    lpf.connect(gain).connect(g.master);
    chord.forEach((hz, idx) => {
      const osc = g.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(hz, now);
      osc.detune.value = (idx - 1.5) * 6;
      osc.connect(lpf);
      osc.start(now);
      osc.stop(now + 3.9);
    });
  };
  triggerPad();
  return window.setInterval(triggerPad, 3400);
}

export function scheduleFireplace(g: AmbientGraphCollector): number {
  return window.setInterval(() => {
    if (!g.isActive('fireplace-cabin')) return;
    if (Math.random() < 0.78) {
      triggerNoiseBurst(g.ctx, g.master, g.noiseBuffer, 1700 + Math.random() * 3400, 4.4, 0.065 + Math.random() * 0.05, 0.004, 0.065 + Math.random() * 0.05);
    }
    if (Math.random() < 0.25) {
      triggerNoiseBurst(g.ctx, g.master, g.noiseBuffer, 260 + Math.random() * 180, 1.1, 0.08, 0.08, 0.45, 'lowpass');
    }
  }, 240);
}

export function scheduleLibrary(g: AmbientGraphCollector): number {
  return window.setInterval(() => {
    if (!g.isActive('library-hall') || Math.random() > 0.28) return;
    triggerNoiseBurst(g.ctx, g.master, g.noiseBuffer, 2400 + Math.random() * 1800, 1.8, 0.024, 0.04, 0.22);
  }, 1100);
}

export function scheduleThunderstorm(g: AmbientGraphCollector): number {
  let tick = 0;
  return window.setInterval(() => {
    if (!g.isActive('thunderstorm')) return;
    tick += 1;
    if (Math.random() < 0.85) {
      triggerNoiseBurst(g.ctx, g.master, g.noiseBuffer, 1600 + Math.random() * 2800, 2.5, 0.055, 0.012, 0.16);
    }
    if (tick % 11 === 0 || Math.random() < 0.08) {
      triggerNoiseBurst(g.ctx, g.master, g.noiseBuffer, 115 + Math.random() * 75, 0.8, 0.24, 0.45, 2.6, 'lowpass');
    }
  }, 380);
}

export function attachOceanSwell(g: AmbientGraphCollector, bedFilter: BiquadFilterNode, bedGain: GainNode) {
  const lfo = g.ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.13;
  const filterDepth = g.ctx.createGain();
  filterDepth.gain.value = 410;
  const gainDepth = g.ctx.createGain();
  gainDepth.gain.value = 0.18;
  lfo.connect(filterDepth).connect(bedFilter.frequency);
  lfo.connect(gainDepth).connect(bedGain.gain);
  lfo.start();
  g.trackSource(lfo);
  g.trackNode(filterDepth);
  g.trackNode(gainDepth);
}

export function scheduleOfficeMurmur(g: AmbientGraphCollector): number {
  const hum = g.ctx.createOscillator();
  hum.type = 'sine';
  hum.frequency.value = 118;
  const humGain = g.ctx.createGain();
  humGain.gain.value = 0.045;
  hum.connect(humGain).connect(g.master);
  hum.start();
  g.trackSource(hum);
  g.trackNode(humGain);
  return window.setInterval(() => {
    if (!g.isActive('office-murmur') || Math.random() > 0.65) return;
    const dur = 0.45 + Math.random() * 0.6;
    triggerNoiseBurst(g.ctx, g.master, g.noiseBuffer, 380 + Math.random() * 480, 2.6, 0.11, dur * 0.35, dur);
  }, 520);
}
