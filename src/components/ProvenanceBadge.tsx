import { Cpu, Database, Layers, Shuffle } from 'lucide-react';
import type { ProvenanceKind } from '../utils/provenance';

interface ProvenanceBadgeProps {
  kind: ProvenanceKind;
  label: string;
  title?: string;
  showIcon?: boolean;
  className?: string;
}

const KIND_STYLES: Record<ProvenanceKind, string> = {
  measured: 'border-line-strong bg-surface-active text-ink-2',
  modeled: 'border-amber-mid/70 bg-amber-soft/55 text-amber-tint',
  curated: 'border-line bg-canvas text-muted',
  mixed: 'border-amber-mid bg-amber-soft/75 text-amber-tint',
};

const KIND_ICONS: Record<ProvenanceKind, typeof Database> = {
  measured: Database,
  modeled: Cpu,
  curated: Layers,
  mixed: Shuffle,
};

export function ProvenanceBadge({
  kind,
  label,
  title,
  showIcon = true,
  className = '',
}: ProvenanceBadgeProps) {
  const Icon = KIND_ICONS[kind];
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono text-[10px] leading-tight whitespace-nowrap min-w-0 max-w-full ${KIND_STYLES[kind]} ${className}`}
    >
      {showIcon && <Icon className="w-2.5 h-2.5 shrink-0 opacity-85" aria-hidden="true" />}
      <span className="truncate">{label}</span>
    </span>
  );
}
