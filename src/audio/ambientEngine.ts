import {
  AMBIENT_THEMES, createPinkNoiseBuffer, LOFI_CHORDS,
  type AmbientThemeId, type AmbientThemeMeta,
} from './ambientPresets';

export { AMBIENT_THEMES, type AmbientThemeId, type AmbientThemeMeta };

class ProceduralAmbientEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeTheme: AmbientThemeId = 'off';
  private volume = 0.55;
  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private loopTimer: number | null = null;
  private chordStep = 0;

  private ensureMaster(ctx: AudioContext): GainNode {
    if (this.ctx !== ctx || !this.masterGain) {
      this.stopNodes();
      this.ctx = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(ctx.destination);
      this.noiseBuffer = createPinkNoiseBuffer(ctx, 4);
    }
    return this.masterGain;
  }

  private stopNodes() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.activeSources.forEach((s) => { try { s.stop(); } catch { /* stopped */ } });
    this.activeNodes.forEach((n) => { try { n.disconnect(); } catch { /* ignore */ } });
    this.activeSources = [];
    this.activeNodes = [];
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.activeTheme !== 'off') {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.42, this.ctx.currentTime, 0.08);
    }
  }

  public start(ctx: AudioContext, theme: AmbientThemeId, vol = this.volume) {
    this.volume = Math.max(0, Math.min(1, vol));
    const master = this.ensureMaster(ctx);
    if (theme === this.activeTheme && this.activeSources.length > 0) return this.setVolume(this.volume);
    this.stopNodes();
    this.activeTheme = theme;
    if (theme === 'off' || !this.noiseBuffer) {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
      return;
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => { /* autoplay */ });

    const bedSrc = ctx.createBufferSource();
    bedSrc.buffer = this.noiseBuffer;
    bedSrc.loop = true;
    const bedFilter = ctx.createBiquadFilter();
    const bedGain = ctx.createGain();

    if (theme === 'lofi-cafe') {
      bedFilter.type = 'bandpass';
      bedFilter.frequency.value = 1150;
      bedFilter.Q.value = 0.48;
      bedGain.gain.value = 0.52;
      this.scheduleRainAndChords(ctx, master, true);
    } else if (theme === 'rainy-study') {
      bedFilter.type = 'lowpass';
      bedFilter.frequency.value = 950;
      bedFilter.Q.value = 0.55;
      bedGain.gain.value = 0.36;
      this.scheduleRainAndChords(ctx, master, false);
    } else {
      bedFilter.type = 'bandpass';
      bedFilter.frequency.value = 440;
      bedFilter.Q.value = 0.7;
      bedGain.gain.value = 0.72;
      this.scheduleOfficeHvacAndMurmur(ctx, master);
    }

    bedSrc.connect(bedFilter).connect(bedGain).connect(master);
    bedSrc.start();
    this.activeSources.push(bedSrc);
    this.activeNodes.push(bedFilter, bedGain);
    master.gain.setTargetAtTime(this.volume * 0.42, ctx.currentTime, 0.12);
  }

  private scheduleRainAndChords(ctx: AudioContext, master: GainNode, withLofiChords: boolean) {
    this.chordStep = 0;
    const triggerChord = () => {
      if (!withLofiChords || !this.ctx || this.activeTheme !== 'lofi-cafe') return;
      const now = ctx.currentTime;
      const chord = LOFI_CHORDS[this.chordStep++ % LOFI_CHORDS.length];
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 1080;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.75);
      lpf.connect(g).connect(master);
      chord.forEach((hz, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(hz * 0.5, now);
        osc.detune.value = (idx - 2) * 3.5;
        osc.connect(lpf);
        osc.start(now + idx * 0.024);
        osc.stop(now + 2.85);
      });
    };

    if (withLofiChords) triggerChord();
    let tick = 0;
    this.loopTimer = window.setInterval(() => {
      tick += 1;
      if (withLofiChords && tick % 6 === 0) triggerChord();
      if (!this.noiseBuffer || Math.random() > 0.72) return;
      const drop = ctx.createBufferSource();
      drop.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800 + Math.random() * 2600;
      bp.Q.value = 3.2;
      const dg = ctx.createGain();
      const now = ctx.currentTime;
      dg.gain.setValueAtTime(0.001, now);
      dg.gain.linearRampToValueAtTime(withLofiChords ? 0.045 : 0.032, now + 0.015);
      dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      drop.connect(bp).connect(dg).connect(master);
      drop.start(now, Math.random() * 2, 0.2);
    }, 460);
  }

  private scheduleOfficeHvacAndMurmur(ctx: AudioContext, master: GainNode) {
    const hum = ctx.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = 118;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.045;
    hum.connect(humGain).connect(master);
    hum.start();
    this.activeSources.push(hum);
    this.activeNodes.push(humGain);

    this.loopTimer = window.setInterval(() => {
      if (!this.noiseBuffer || Math.random() > 0.65) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = 380 + Math.random() * 480;
      formant.Q.value = 2.6;
      const mg = ctx.createGain();
      const now = ctx.currentTime;
      const dur = 0.45 + Math.random() * 0.6;
      mg.gain.setValueAtTime(0.001, now);
      mg.gain.linearRampToValueAtTime(0.11, now + dur * 0.35);
      mg.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      src.connect(formant).connect(mg).connect(master);
      src.start(now, Math.random() * 2, dur + 0.05);
    }, 520);
  }

  public stop() {
    this.activeTheme = 'off';
    if (this.ctx && this.masterGain) this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    this.stopNodes();
  }
}

export const ambientEngine = new ProceduralAmbientEngine();
