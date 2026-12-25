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
  measured: 'border-line bg-canvas/60 text-ink-3',
  modeled: 'border-amber-mid/30 bg-amber-soft/20 text-muted',
  curated: 'border-line-soft bg-canvas/40 text-subtle',
  mixed: 'border-dashed border-amber-mid/40 bg-amber-soft/20 text-muted',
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
