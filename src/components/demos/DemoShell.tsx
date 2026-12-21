import type { ReactNode } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import { ProvenanceBadge } from '../ProvenanceBadge';

interface DemoShellProps {
  title: string;
  subtitle?: string;
  autoState: boolean;
  autoLabel?: string;
  onToggleAuto: () => void;
  controls?: ReactNode;
  stageTagLeft?: string;
  stageTagRight?: string;
  stageChildren: ReactNode;
  stageClassName?: string;
  description: string;
  metricBadge?: string;
  audioLabel: string;
  onPlayAudio: () => void;
}

export function DemoShell({
  title,
  subtitle,
  autoState,
  autoLabel,
  onToggleAuto,
  controls,
  stageTagLeft,
  stageTagRight,
  stageChildren,
  stageClassName = 'h-[208px] sm:h-[234px]',
  description,
  metricBadge,
  audioLabel,
  onPlayAudio,
}: DemoShellProps) {
  return (
    <div className="space-y-3.5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h3 className="text-sm font-bold text-ink leading-tight">{title}</h3>
            <ProvenanceBadge
              kind="modeled"
              label="Simulated · DSP"
              title="Interactive walkthrough audio and visual curves are modeled via SwitchLab Physical DSP to illustrate acoustic principles — not per-unit lab recordings."
            />
            <button
              type="button"
              onClick={onToggleAuto}
              aria-pressed={autoState}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-md border flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                autoState
                  ? 'border-amber-mid bg-amber-soft text-amber-tint'
                  : 'border-line bg-canvas text-muted hover:text-ink hover:border-line-strong'
              }`}
            >
              {autoState ? <Pause className="w-2.5 h-2.5 shrink-0" /> : <Play className="w-2.5 h-2.5 shrink-0" />}
              <span>{autoLabel ?? (autoState ? 'Auto Tour' : 'Play Loop')}</span>
            </button>
          </div>
          {subtitle && <p className="text-[11px] text-muted leading-snug">{subtitle}</p>}
        </div>

        {controls && <div className="flex flex-wrap items-center gap-1.5 max-w-full shrink-0">{controls}</div>}
      </div>

      <div className={`relative rounded-xl bg-canvas border border-line studio-grid-bg overflow-hidden min-w-0 ${stageClassName}`}>
        {(stageTagLeft || stageTagRight) && (
          <div className="pointer-events-none absolute top-2.5 left-3 right-3 z-10 flex items-center justify-between gap-2 font-mono text-[10px] tracking-wide tabular-nums">
            {stageTagLeft ? (
              <span className="text-amber-accent font-medium truncate">{stageTagLeft}</span>
            ) : <span />}
            {stageTagRight && (
              <span className="text-subtle shrink-0">{stageTagRight}</span>
            )}
          </div>
        )}
        <div className="w-full h-full flex items-center justify-center p-2 sm:p-3 pt-7 sm:pt-8">
          {stageChildren}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5 min-w-0">
        <div className="space-y-1 min-w-0 flex-1">
          <p className="text-xs text-muted leading-relaxed">{description}</p>
          {metricBadge && (
            <div className="font-mono text-[11px] text-ink-3 tabular-nums">{metricBadge}</div>
          )}
        </div>
        <button
          type="button"
          onClick={onPlayAudio}
          className="px-3.5 py-2 min-h-[38px] rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:bg-cta hover:text-cta-ink hover:border-cta text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" />
          <span>{audioLabel}</span>
        </button>
      </div>
    </div>
  );
}

/** Shared segmented option button inside DemoShell controls slot. */
export function DemoSegmentGroup({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-canvas border border-line max-w-full">
      {children}
    </div>
  );
}

export function DemoSegmentButton({
  active,
  danger,
  onClick,
  children,
}: {
  active: boolean;
  danger?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const activeStyle = danger
    ? 'bg-rose-soft text-rose-accent border border-rose-accent/35 font-semibold'
    : 'bg-cta text-cta-ink border border-transparent font-semibold';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap transition-colors duration-100 ${
        active ? activeStyle : 'text-muted hover:text-ink border border-transparent'
      }`}
    >
      {children}
    </button>
  );
}
