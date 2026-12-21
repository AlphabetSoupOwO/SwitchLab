import type { AcousticPhase, ModRackState, PhaseEvent, ProviderSample, SwitchProfile, SwitchType } from '../types/switch';
import { hasValidAudioMagicBytes, isAllowedCdnAudioUrl, readResponseBytesWithLimit, unwrapProxyToCdnUrl } from '../utils/cdnUrl';
import { getCachedAudioBytes, putCachedAudioBytes } from '../utils/idbCache';
import { analyzeSwitchAudioBuffer } from './audioBufferAnalyzer';
import { computeSampleModPitch } from './dspCoefficients';
import { applyModFilterChain, buildAcousticGraph, type AcousticGraphNodes } from './dspGraph';
import { triggerPolyphonicPadHit } from './padVoice';
import { getProviderRigBias, synthesizeDownstroke, synthesizeUpstroke, TYPING_BURST_PATTERN, type KeyRole } from './synthVoices';

export type { KeyRole };
type PhaseListener = (event: PhaseEvent) => void;
type AnalysisListener = (switchId: string, patch: Partial<SwitchProfile>) => void;
const FFT_BANDS = [80, 140, 220, 340, 520, 800, 1200, 1800, 2400, 3600, 5200, 7500];
const MAX_MEMORY_AUDIO_BUFFERS = 48;

class AcousticStudioEngine {
  private ctx: AudioContext | null = null;
  private nodes: AcousticGraphNodes | null = null;
  private sampleCache = new Map<string, AudioBuffer>();
  private loadingSamples = new Set<string>();
  private analyzedIds = new Set<string>();
  private listeners = new Set<PhaseListener>();
  private analysisListeners = new Set<AnalysisListener>();
  private scheduledTimers: number[] = [];
  private phaseTimers: number[] = [];
  private eventCounter = 0;
  private currentMods: ModRackState | null = null;
  private lastSourceMode: 'sample' | 'dsp' = 'dsp';
  private unlockBound = false;

  constructor() {
    this.bindTouchUnlock();
  }

  private bindTouchUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const detach = () => {
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('touchend', unlock, true);
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('pointerup', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
    const unlock = () => {
      const ctx = this.ctx ?? this.createContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        void ctx.resume().then(() => {
          if (ctx.state === 'running') detach();
        }).catch(() => { /* ignore autoplay restriction */ });
      } else if (ctx.state === 'running') {
        detach();
      }
    };
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
    window.addEventListener('touchend', unlock, { capture: true, passive: true });
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('pointerup', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
  }

  private createContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      this.nodes = buildAcousticGraph(this.ctx);
      if (this.currentMods) applyModFilterChain(this.ctx, this.nodes, this.currentMods);
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlockFromGesture() {
    this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    this.bindTouchUnlock();
    const ctx = this.ctx ?? this.createContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => { /* ignore autoplay restriction */ });
    }
    return ctx;
  }

  public applyMods(mods: ModRackState) {
    this.currentMods = mods;
    if (this.ctx && this.nodes) applyModFilterChain(this.ctx, this.nodes, mods);
  }

  public getAnalyser(): AnalyserNode | null { return this.nodes?.analyser ?? null; }

  public captureSpectrumSnapshot(): number[] | null {
    if (!this.ctx || !this.nodes) return null;
    const analyser = this.nodes.analyser;
    const bins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    analyser.getByteFrequencyData(bins);
    const binHz = this.ctx.sampleRate / analyser.fftSize;
    return FFT_BANDS.map((hz) => {
      const center = Math.max(1, Math.min(bins.length - 2, Math.round(hz / binHz)));
      const peak = Math.max(bins[center - 1], bins[center], bins[center + 1]);
      return Math.max(10, Math.min(98, Math.round((peak / 255) * 95 + 10)));
    });
  }

  public subscribePhases(listener: PhaseListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  public subscribeAnalysis(listener: AnalysisListener): () => void {
    this.analysisListeners.add(listener);
    return () => { this.analysisListeners.delete(listener); };
  }

  public getLastSourceMode(): 'sample' | 'dsp' { return this.lastSourceMode; }

  private emitPhase(phase: AcousticPhase, travelMm: number, forceGf: number, label: string, sourceMode: 'sample' | 'dsp', switchName: string, switchType?: SwitchType) {
    this.lastSourceMode = sourceMode;
    this.listeners.forEach((cb) => cb({ id: ++this.eventCounter, phase, timestamp: performance.now(), travelMm, forceGf, label, sourceMode, switchName, switchType }));
  }

  private maybeAnalyzeBuffer(sw: SwitchProfile | undefined, buffer: AudioBuffer) {
    if (!sw || sw.audioAnalyzed || this.analyzedIds.has(sw.id)) return;
    this.analyzedIds.add(sw.id);
    const patch = analyzeSwitchAudioBuffer(sw, buffer);
    if (patch) this.analysisListeners.forEach((cb) => cb(sw.id, patch));
  }

  private async fetchAndDecodeAudio(rawUrl: string, onDecoded?: (buf: AudioBuffer) => void) {
    const resolvedUrl = unwrapProxyToCdnUrl(rawUrl);
    if (!isAllowedCdnAudioUrl(resolvedUrl)) return;
    const existing = this.sampleCache.get(resolvedUrl);
    if (existing) { onDecoded?.(existing); return; }
    if (this.loadingSamples.has(resolvedUrl)) return;
    this.loadingSamples.add(resolvedUrl);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const OfflineCtx = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
      const decoder = this.ctx || new OfflineCtx(1, 44100, 44100);
      const cachedBytes = await getCachedAudioBytes(resolvedUrl);
      if (cachedBytes) {
        const decoded = await decoder.decodeAudioData(cachedBytes.slice(0));
        this.cacheAudioBuffer(resolvedUrl, decoded);
        onDecoded?.(decoded);
        return;
      }

      const res = await fetch(resolvedUrl, {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (res.ok && (!res.url || isAllowedCdnAudioUrl(res.url))) {
        const bytesUint = await readResponseBytesWithLimit(res, 5 * 1024 * 1024);
        const bytes = bytesUint.buffer.slice(bytesUint.byteOffset, bytesUint.byteOffset + bytesUint.byteLength) as ArrayBuffer;
        if (hasValidAudioMagicBytes(bytes)) {
          void putCachedAudioBytes(resolvedUrl, bytes.slice(0));
          const decoded = await decoder.decodeAudioData(bytes);
          if (decoded.duration <= 12) {
            this.cacheAudioBuffer(resolvedUrl, decoded);
            onDecoded?.(decoded);
          }
        }
      }
    } catch { /* fallback to DSP */ } finally {
      window.clearTimeout(timer);
      this.loadingSamples.delete(resolvedUrl);
    }
  }

  public async prefetchProviderSample(provider?: ProviderSample, sw?: SwitchProfile) {
    if (provider?.audioUrl) {
      await this.fetchAndDecodeAudio(provider.audioUrl, (buf) => this.maybeAnalyzeBuffer(sw, buf));
    }
    if (provider?.upAudioUrl) {
      void this.fetchAndDecodeAudio(provider.upAudioUrl);
    }
  }

  private cacheAudioBuffer(url: string, buffer: AudioBuffer) {
    if (this.sampleCache.has(url)) {
      this.sampleCache.delete(url);
    } else if (this.sampleCache.size >= MAX_MEMORY_AUDIO_BUFFERS) {
      const oldest = this.sampleCache.keys().next().value;
      if (oldest !== undefined) this.sampleCache.delete(oldest);
    }
    this.sampleCache.set(url, buffer);
  }

  private clearPhaseTimers() {
    this.phaseTimers.forEach((id) => window.clearTimeout(id));
    this.phaseTimers = [];
  }

  private schedulePhaseTimer(fn: () => void, delayMs: number) {
    const id = window.setTimeout(() => {
      this.phaseTimers = this.phaseTimers.filter((t) => t !== id);
      fn();
    }, delayMs);
    this.phaseTimers.push(id);
  }

  public triggerDownstroke(sw: SwitchProfile, mods: ModRackState, provider?: ProviderSample, keyRole: KeyRole = 'alpha') {
    const ctx = this.ensureContext();
    this.applyMods(mods);
    this.clearPhaseTimers();
    const sampleUrl = provider?.audioUrl ? unwrapProxyToCdnUrl(provider.audioUrl) : undefined;
    const cached = sampleUrl ? this.sampleCache.get(sampleUrl) : undefined;
    if (cached) this.maybeAnalyzeBuffer(sw, cached);
    else if (sampleUrl) void this.prefetchProviderSample(provider, sw);
    const rig = getProviderRigBias(provider);
    const keyRolePitch = keyRole === 'space' ? 0.72 : keyRole === 'modifier' ? 0.86 : 0.97 + Math.random() * 0.06;
    const modPitch = computeSampleModPitch(mods, sw);
    const sourceMode: 'sample' | 'dsp' = cached ? 'sample' : 'dsp';

    this.emitPhase('pre-travel', 0.4, Math.round(sw.actuationForce * 0.65), 'Stem Pre-Travel', sourceMode, sw.name, sw.type);
    this.schedulePhaseTimer(() => {
      const actLabel = sw.type === 'clicky' ? 'Click Bar / Jacket Snap' : sw.type === 'tactile' ? 'Tactile Leaf Bump' : 'Actuation Crossing';
      this.emitPhase('actuation', sw.preTravel, sw.actuationForce, actLabel, sourceMode, sw.name, sw.type);
    }, Math.max(6, Math.round((sw.preTravel / sw.totalTravel) * 20)));
    this.schedulePhaseTimer(() => this.emitPhase('bottom-out', sw.totalTravel, sw.bottomOutForce, 'Housing Bottom-Out', sourceMode, sw.name, sw.type), 24);

    if (!ctx) return;
    if (cached && cached.duration > 0.01 && this.nodes) {
      const src = ctx.createBufferSource();
      src.buffer = cached;
      src.playbackRate.value = Math.max(0.5, Math.min(1.8, keyRolePitch * modPitch));
      const g = ctx.createGain();
      g.gain.setValueAtTime(1.15 * rig.gainMult, ctx.currentTime);
      src.connect(g).connect(this.nodes.inputBus);
      src.start(ctx.currentTime);
      src.stop(ctx.currentTime + Math.min(0.42, cached.duration));
      return;
    }
    if (this.nodes) synthesizeDownstroke(ctx, this.nodes, sw, mods, rig.pitchMult * keyRolePitch, rig.brightnessOffset, keyRole);
  }

  public triggerUpstroke(sw: SwitchProfile, mods: ModRackState, provider?: ProviderSample, keyRole: KeyRole = 'alpha') {
    const ctx = this.ensureContext();
    this.applyMods(mods);
    this.clearPhaseTimers();
    const upUrl = provider?.upAudioUrl ? unwrapProxyToCdnUrl(provider.upAudioUrl) : undefined;
    const cachedUp = upUrl ? this.sampleCache.get(upUrl) : undefined;
    if (!cachedUp && upUrl) void this.fetchAndDecodeAudio(provider!.upAudioUrl!);
    const rig = getProviderRigBias(provider);
    const keyRolePitch = keyRole === 'space' ? 0.76 : keyRole === 'modifier' ? 0.88 : 0.98 + Math.random() * 0.05;
    const modPitch = computeSampleModPitch(mods, sw);
    const sourceMode: 'sample' | 'dsp' = cachedUp ? 'sample' : 'dsp';
    this.emitPhase('top-out', 0, Math.round(sw.actuationForce * 0.45), 'Top-Out Return', sourceMode, sw.name, sw.type);
    if (!ctx) return;
    if (cachedUp && cachedUp.duration > 0.01 && this.nodes) {
      const src = ctx.createBufferSource();
      src.buffer = cachedUp;
      src.playbackRate.value = Math.max(0.5, Math.min(1.8, keyRolePitch * modPitch));
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.95 * rig.gainMult, ctx.currentTime);
      src.connect(g).connect(this.nodes.inputBus);
      src.start(ctx.currentTime);
      src.stop(ctx.currentTime + Math.min(0.32, cachedUp.duration));
      return;
    }
    if (this.nodes) synthesizeUpstroke(ctx, this.nodes, sw, mods, rig.pitchMult * keyRolePitch, rig.brightnessOffset, keyRole);
  }

  public stopActiveSequences() {
    this.scheduledTimers.forEach((id) => window.clearTimeout(id));
    this.scheduledTimers = [];
    this.clearPhaseTimers();
  }

  private scheduleTimer(fn: () => void, delayMs: number) {
    const id = window.setTimeout(() => {
      this.scheduledTimers = this.scheduledTimers.filter((t) => t !== id);
      fn();
    }, delayMs);
    this.scheduledTimers.push(id);
  }

  public playAuditionCycle(sw: SwitchProfile, mods: ModRackState, provider?: ProviderSample, keyRole: KeyRole = 'alpha') {
    this.stopActiveSequences();
    this.triggerDownstroke(sw, mods, provider, keyRole);
    this.scheduleTimer(() => {
      this.triggerUpstroke(sw, mods, provider, keyRole);
      this.scheduleTimer(() => this.emitPhase('idle', 0, 0, 'Rest Position', 'dsp', sw.name, sw.type), 95);
    }, 115);
  }

  public playTypingBurst(sw: SwitchProfile, mods: ModRackState, provider?: ProviderSample) {
    this.stopActiveSequences();
    if (provider?.audioUrl) void this.prefetchProviderSample(provider, sw);
    TYPING_BURST_PATTERN.forEach((step, idx) => {
      this.scheduleTimer(() => {
        this.triggerDownstroke(sw, mods, provider, step.role);
        this.scheduleTimer(() => {
          this.triggerUpstroke(sw, mods, provider, step.role);
          if (idx === TYPING_BURST_PATTERN.length - 1) this.scheduleTimer(() => this.emitPhase('idle', 0, 0, 'Rest Position', 'dsp', sw.name, sw.type), 90);
        }, step.hold);
      }, step.delay);
    });
  }

  public getAudioContext(): AudioContext | null {
    return this.ensureContext();
  }

  public triggerPadHit(
    sw: SwitchProfile,
    mods: ModRackState,
    keyRole: KeyRole = 'alpha',
    pitchOffset = 1,
    gainBoost = 1
  ) {
    const ctx = this.ensureContext();
    this.applyMods(mods);
    const provider = sw.providers[0];
    const sampleUrl = provider?.audioUrl ? unwrapProxyToCdnUrl(provider.audioUrl) : undefined;
    const cached = sampleUrl ? this.sampleCache.get(sampleUrl) : undefined;
    if (!cached && sampleUrl) void this.prefetchProviderSample(provider, sw);
    if (ctx && this.nodes) {
      triggerPolyphonicPadHit(ctx, this.nodes, sw, mods, provider, keyRole, cached, pitchOffset, gainBoost);
      this.emitPhase('bottom-out', sw.totalTravel, sw.bottomOutForce, `Pad · ${sw.name}`, cached ? 'sample' : 'dsp', sw.name, sw.type);
    }
  }
}

export const acousticEngine = new AcousticStudioEngine();
