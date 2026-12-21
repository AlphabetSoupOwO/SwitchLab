import { useEffect, useRef } from 'react';
import { HelpCircle } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import { useAcousticPhase } from '../hooks/useAcousticPhase';
import { useIsDarkTheme } from '../hooks/useThemeMode';
import type { AcousticPhase, PhaseEvent, SwitchProfile } from '../types/switch';
import { drawAcousticFrame } from '../utils/spectrumRenderer';
import type { VisualDemoTopic } from './FeatureVisualDemos';
import { ProvenanceBadge } from './ProvenanceBadge';

interface AcousticPhaseRibbonProps {
  sw: SwitchProfile;
  currentPhase?: AcousticPhase;
  recentEvents?: PhaseEvent[];
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

const PHASE_STEPS: Array<{ key: AcousticPhase; label: string; sub: string; fullSub: string }> = [
  { key: 'pre-travel', label: 'Pre-Travel', sub: 'Rail Glide', fullSub: 'Rail Glide' },
  { key: 'actuation', label: 'Actuation', sub: 'Trigger', fullSub: 'Leaf Trigger' },
  { key: 'bottom-out', label: 'Bottom-Out', sub: 'Impact', fullSub: 'Housing Impact' },
  { key: 'top-out', label: 'Top-Out', sub: 'Return', fullSub: 'Stem Return' },
];

export function AcousticPhaseRibbon({
  sw,
  currentPhase: propPhase,
  recentEvents: propEvents,
  onOpenVisualGuide,
}: AcousticPhaseRibbonProps) {
  const phaseStore = useAcousticPhase();
  const currentPhase = propPhase ?? phaseStore.currentPhase;
  const recentEvents = propEvents ?? phaseStore.recentEvents;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDark = useIsDarkTheme();
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const activeUntilRef = useRef<number>(0);

  if (currentPhase !== 'idle' || phaseStore.lastTriggerAt > 0) {
    activeUntilRef.current = Math.max(activeUntilRef.current, performance.now() + 1200);
  }

  useEffect(() => {
    let rafId = 0;
    let freqBuffer = new Uint8Array(new ArrayBuffer(512));
    let waveBuffer = new Uint8Array(new ArrayBuffer(512));

    const drawOnce = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const analyser = acousticEngine.getAnalyser();
      if (analyser && freqBuffer.length !== analyser.frequencyBinCount) {
        freqBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        waveBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }
      if (canvas && ctx) {
        drawAcousticFrame(ctx, canvas.width, canvas.height, analyser, freqBuffer, waveBuffer, isDarkRef.current);
      }
    };

    const renderLoop = () => {
      drawOnce();
      if (performance.now() < activeUntilRef.current) {
        rafId = window.requestAnimationFrame(renderLoop);
      } else {
        rafId = 0;
      }
    };

    drawOnce();
    if (performance.now() < activeUntilRef.current) {
      rafId = window.requestAnimationFrame(renderLoop);
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark, sw.id, currentPhase, phaseStore.lastTriggerAt]);

  const latestEvent = recentEvents[0];
  const latestTimestamp = latestEvent?.timestamp ?? 0;

  return (
    <div className="@container/ribbon flex flex-col justify-between h-full bg-surface border border-line rounded-xl p-3.5 sm:p-4 gap-3 studio-card min-w-0">
      <div className="flex flex-col @lg/ribbon:flex-row @lg/ribbon:items-center justify-between gap-2 border-b border-line pb-2.5 min-w-0">
        <div className="min-w-0 space-y-0.5">
          <h3 className="text-sm font-semibold text-ink leading-snug">Acoustic Phase &amp; Spectrum</h3>
          <p className="text-xs text-muted leading-snug">Live waveform across pre-travel, actuation, bottom-out, and return</p>
        </div>
        <div className="flex flex-wrap items-center justify-between @lg/ribbon:justify-end gap-x-3 gap-y-1 shrink-0">
          <div className="font-mono text-xs tabular-nums whitespace-nowrap">
            <span className="text-muted">Fundamental </span>
            <span className="text-amber-accent font-medium">{sw.acousticSignature.fundamentalHz} Hz</span>
          </div>
          {onOpenVisualGuide && (
            <button type="button" onClick={() => onOpenVisualGuide('phases')} className="text-xs text-amber-accent hover:text-amber-tint flex items-center gap-1 whitespace-nowrap transition-colors">
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              How Phases Work
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 @md/ribbon:grid-cols-4 gap-2 min-w-0">
        {PHASE_STEPS.map((step) => {
          const isActive = currentPhase === step.key;
          const matchingEvt = recentEvents.find((e) => e.phase === step.key && latestTimestamp - e.timestamp < 500);
          const wasHitInStroke = Boolean(matchingEvt) && currentPhase !== 'idle';

          const activeClass =
            step.key === 'bottom-out'
              ? 'border-amber-accent bg-amber-soft text-amber-tint ring-1 ring-amber-accent/35'
              : step.key === 'actuation' || step.key === 'top-out'
                ? 'border-amber-mid bg-amber-soft/75 text-amber-tint ring-1 ring-amber-mid/40'
                : 'border-line-strong bg-panel text-ink ring-1 ring-amber-mid/25';

          const hitTrailClass =
            step.key === 'bottom-out'
              ? 'border-amber-mid bg-amber-soft/60 text-amber-tint'
              : step.key === 'actuation' || step.key === 'top-out'
                ? 'border-amber-mid/70 bg-amber-soft/40 text-amber-tint'
                : 'border-line-strong bg-surface-active text-ink-2';

          const titleText =
            step.key === 'actuation'
              ? sw.type === 'clicky'
                ? 'Click Snap'
                : sw.type === 'tactile'
                  ? 'Tactile'
                  : 'Actuation'
              : step.label;

          return (
            <div
              key={step.key}
              title={`${titleText} — ${step.fullSub}${matchingEvt ? ` (${matchingEvt.travelMm.toFixed(1)} mm)` : ''}`}
              className={`px-2 py-2 rounded-lg border transition-colors duration-100 min-w-0 flex flex-col justify-between ${
                isActive ? activeClass : wasHitInStroke ? hitTrailClass : 'border-line bg-canvas/70 text-muted'
              }`}
            >
              <div className="text-[11px] font-medium leading-tight break-words">
                {titleText}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5 font-mono text-[10px] opacity-85 leading-tight mt-1 min-w-0">
                <span className="break-words">{step.sub}</span>
                {matchingEvt && (
                  <span className="tabular-nums shrink-0 font-medium">
                    {matchingEvt.travelMm.toFixed(1)}mm
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative w-full h-28 @md/ribbon:h-36 rounded-md bg-canvas border border-line overflow-hidden studio-grid-bg">
        <canvas ref={canvasRef} width={560} height={144} className="w-full h-full block" />
        <div className="pointer-events-none absolute bottom-1.5 left-2.5 right-2.5 flex items-center justify-between gap-2 font-mono text-[10px] text-subtle tabular-nums">
          <span>60 Hz <span className="hidden @md/ribbon:inline">(Thock)</span></span>
          <span>1.2 kHz <span className="hidden @md/ribbon:inline">(Clack)</span></span>
          <span className="hidden @md/ribbon:inline">2.4 kHz (PE Pop)</span>
          <span>6+ kHz <span className="hidden @md/ribbon:inline">(Click)</span></span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-2.5 mt-0.5 border-t border-line text-xs min-w-0">
        <span className="text-muted leading-snug min-w-0 break-words">
          {latestEvent
            ? `${latestEvent.label} · ${latestEvent.travelMm.toFixed(1)} mm · ${latestEvent.forceGf} gf`
            : 'Trigger a keystroke to inspect acoustic phases'}
        </span>
        <ProvenanceBadge
          kind={latestEvent?.sourceMode === 'sample' ? 'measured' : 'modeled'}
          label={latestEvent?.sourceMode === 'sample' ? 'Scraped WAV + DSP' : 'Modeled · Physical DSP'}
          title={
            latestEvent?.sourceMode === 'sample'
              ? 'Playback uses a single-rig scraped WAV sample (non-lab; unit/mic variance applies), routed through simulated RBJ biquad DSP when mods are active.'
              : 'Playback is synthesized via SwitchLab Physical DSP from switch specs, polymers, and active mods.'
          }
        />
      </div>
    </div>
  );
}
