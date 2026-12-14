import { useEffect, useRef } from 'react';
import { HelpCircle } from 'lucide-react';
import { acousticEngine } from '../audio/acousticEngine';
import { useIsDarkTheme } from '../hooks/useThemeMode';
import type { AcousticPhase, PhaseEvent, SwitchProfile } from '../types/switch';
import { drawAcousticFrame } from '../utils/spectrumRenderer';
import type { VisualDemoTopic } from './FeatureVisualDemos';

interface AcousticPhaseRibbonProps {
  sw: SwitchProfile;
  currentPhase: AcousticPhase;
  recentEvents: PhaseEvent[];
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}

const PHASE_STEPS: Array<{ key: AcousticPhase; label: string; sub: string }> = [
  { key: 'pre-travel', label: 'Pre-Travel', sub: 'Rail Glide' },
  { key: 'actuation', label: 'Click / Tactile', sub: 'Leaf Trigger' },
  { key: 'bottom-out', label: 'Bottom-Out', sub: 'Housing Impact' },
  { key: 'top-out', label: 'Top-Out', sub: 'Stem Return' },
];

export function AcousticPhaseRibbon({ sw, currentPhase, recentEvents, onOpenVisualGuide }: AcousticPhaseRibbonProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDark = useIsDarkTheme();
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  useEffect(() => {
    let rafId = 0;
    const freqBuffer = new Uint8Array(new ArrayBuffer(256));
    const waveBuffer = new Uint8Array(new ArrayBuffer(256));

    const renderFrame = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        drawAcousticFrame(ctx, canvas.width, canvas.height, acousticEngine.getAnalyser(), freqBuffer, waveBuffer, isDarkRef.current);
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const latestEvent = recentEvents[0];
  const latestTimestamp = latestEvent?.timestamp ?? 0;

  return (
    <div className="flex flex-col justify-between h-full bg-surface border border-line rounded-lg p-3.5 sm:p-4 gap-3 studio-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 border-b border-line pb-2.5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">Acoustic Phase &amp; Spectrum</h3>
          <p className="text-xs text-muted">Live oscilloscope with pre-travel, actuation, bottom-out, and top-out highlights</p>
        </div>
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
          {onOpenVisualGuide && (
            <button type="button" onClick={() => onOpenVisualGuide('phases')} className="text-xs text-cyan-accent hover:text-cyan-tint flex items-center gap-1 whitespace-nowrap transition-colors">
              <HelpCircle className="w-3.5 h-3.5" />
              How Phases Work
            </button>
          )}
          <div className="font-mono text-xs tabular-nums whitespace-nowrap">
            <span className="text-muted">Fundamental </span>
            <span className="text-amber-accent">{sw.acousticSignature.fundamentalHz} Hz</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {PHASE_STEPS.map((step) => {
          const isActive = currentPhase === step.key;
          const matchingEvt = recentEvents.find((e) => e.phase === step.key && latestTimestamp - e.timestamp < 500);
          const wasHitInStroke = Boolean(matchingEvt) && currentPhase !== 'idle';

          const activeClass =
            step.key === 'bottom-out'
              ? 'border-[#F59E0B] bg-[#F59E0B]/18 text-amber-tint ring-1 ring-[#F59E0B]/40'
              : step.key === 'actuation' || step.key === 'top-out'
                ? 'border-[#06B6D4] bg-[#06B6D4]/18 text-cyan-tint ring-1 ring-[#06B6D4]/40'
                : 'border-line-strong bg-panel text-ink ring-1 ring-[#F59E0B]/25';

          const hitTrailClass =
            step.key === 'bottom-out'
              ? 'border-[#F59E0B]/45 bg-[#F59E0B]/10 text-amber-tint'
              : step.key === 'actuation' || step.key === 'top-out'
                ? 'border-[#06B6D4]/45 bg-[#06B6D4]/10 text-cyan-tint'
                : 'border-line-strong bg-surface-active text-ink-2';

          const titleText =
            step.key === 'actuation'
              ? sw.type === 'clicky'
                ? 'Clicking'
                : sw.type === 'tactile'
                  ? 'Tactile Bump'
                  : 'Actuation'
              : step.label;

          return (
            <div
              key={step.key}
              className={`px-2.5 sm:px-3 py-2 rounded-md border transition-colors duration-100 min-w-0 ${
                isActive ? activeClass : wasHitInStroke ? hitTrailClass : 'border-line bg-canvas/70 text-muted'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-xs font-medium leading-tight">
                <span>{titleText}</span>
                {matchingEvt && (
                  <span className="font-mono text-[10px] opacity-85 tabular-nums shrink-0">
                    {matchingEvt.travelMm.toFixed(1)}mm
                  </span>
                )}
              </div>
              <div className="font-mono text-[11px] opacity-75 leading-tight mt-0.5">{step.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="relative w-full h-28 sm:h-36 rounded-md bg-canvas border border-line overflow-hidden studio-grid-bg">
        <canvas ref={canvasRef} width={560} height={144} className="w-full h-full block" />
        <div className="pointer-events-none absolute bottom-1.5 left-2.5 right-2.5 flex items-center justify-between gap-2 font-mono text-[10px] text-subtle tabular-nums">
          <span>60 Hz (Thock)</span>
          <span>1.2 kHz (Clack)</span>
          <span className="hidden sm:inline">2.4 kHz (PE Pop)</span>
          <span>6+ kHz (Click)</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2 border-t border-line text-xs">
        <span className="text-muted leading-snug">
          {latestEvent
            ? `${latestEvent.label} · ${latestEvent.travelMm.toFixed(1)} mm · ${latestEvent.forceGf} gf`
            : 'Trigger a keystroke to inspect real-time acoustic phases'}
        </span>
        <span className="font-mono text-[11px] text-muted shrink-0">
          {latestEvent?.sourceMode === 'sample' ? 'Scraped Sample + DSP' : 'Physical DSP Model'}
        </span>
      </div>
    </div>
  );
}
