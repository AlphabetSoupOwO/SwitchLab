interface FilterChipButtonProps {
  label: string;
  active: boolean;
  count?: number;
  title?: string;
  mono?: boolean;
  onClick: () => void;
}

export function FilterChipButton({ label, active, count, title, mono = false, onClick }: FilterChipButtonProps) {
  const isZero = !active && count === 0;
  return (
    <button
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={`px-2.5 py-1.5 sm:py-1 min-h-[34px] sm:min-h-0 rounded-lg border text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
        active
          ? 'bg-amber-soft border-amber-mid text-amber-tint font-semibold'
          : isZero
            ? 'bg-surface/50 border-line-soft text-subtle/60 hover:text-muted hover:border-line'
            : 'bg-surface border-line text-muted hover:text-ink hover:border-line-strong'
      }`}
    >
      <span className={mono ? 'font-mono' : ''}>{label}</span>
      {count !== undefined && (
        <span
          className={`font-mono text-[10px] tabular-nums ${
            active ? 'text-amber-accent' : isZero ? 'text-subtle/50' : 'text-subtle'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
