import {
  attachOceanSwell, scheduleFireplace, scheduleLibrary, scheduleOfficeMurmur,
  scheduleRainOrChords, scheduleSynthPad, scheduleThunderstorm, type AmbientGraphCollector,
} from './ambientGenerators';
import {
  AMBIENT_THEMES, createPinkNoiseBuffer, type AmbientThemeId, type AmbientThemeMeta,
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
    const collector: AmbientGraphCollector = {
      ctx, master, noiseBuffer: this.noiseBuffer,
      isActive: (t) => this.ctx === ctx && this.activeTheme === t,
      trackSource: (s) => this.activeSources.push(s),
      trackNode: (n) => this.activeNodes.push(n),
    };

    if (theme === 'lofi-cafe') {
      bedFilter.type = 'bandpass'; bedFilter.frequency.value = 1150; bedFilter.Q.value = 0.48; bedGain.gain.value = 0.52;
      this.loopTimer = scheduleRainOrChords(collector, 'lofi-cafe');
    } else if (theme === 'rainy-study') {
      bedFilter.type = 'lowpass'; bedFilter.frequency.value = 950; bedFilter.Q.value = 0.55; bedGain.gain.value = 0.36;
      this.loopTimer = scheduleRainOrChords(collector, 'rainy-study');
    } else if (theme === 'library-hall') {
      bedFilter.type = 'lowpass'; bedFilter.frequency.value = 640; bedFilter.Q.value = 0.5; bedGain.gain.value = 0.22;
      this.loopTimer = scheduleLibrary(collector);
    } else if (theme === 'fireplace-cabin') {
      bedFilter.type = 'lowpass'; bedFilter.frequency.value = 520; bedFilter.Q.value = 0.6; bedGain.gain.value = 0.34;
      this.loopTimer = scheduleFireplace(collector);
    } else if (theme === 'synth-late-night') {
      bedFilter.type = 'bandpass'; bedFilter.frequency.value = 1400; bedFilter.Q.value = 0.45; bedGain.gain.value = 0.24;
      this.loopTimer = scheduleSynthPad(collector);
    } else if (theme === 'ocean-porch') {
      bedFilter.type = 'lowpass'; bedFilter.frequency.value = 680; bedFilter.Q.value = 0.65; bedGain.gain.value = 0.36;
      attachOceanSwell(collector, bedFilter, bedGain);
    } else if (theme === 'thunderstorm') {
      bedFilter.type = 'bandpass'; bedFilter.frequency.value = 1550; bedFilter.Q.value = 0.38; bedGain.gain.value = 0.64;
      this.loopTimer = scheduleThunderstorm(collector);
    } else {
      bedFilter.type = 'bandpass'; bedFilter.frequency.value = 440; bedFilter.Q.value = 0.7; bedGain.gain.value = 0.72;
      this.loopTimer = scheduleOfficeMurmur(collector);
    }

    bedSrc.connect(bedFilter).connect(bedGain).connect(master);
    bedSrc.start();
    this.activeSources.push(bedSrc);
    this.activeNodes.push(bedFilter, bedGain);
    master.gain.setTargetAtTime(this.volume * 0.42, ctx.currentTime, 0.12);
  }

  public stop() {
    this.activeTheme = 'off';
    if (this.ctx && this.masterGain) this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    this.stopNodes();
  }
}

export const ambientEngine = new ProceduralAmbientEngine();
