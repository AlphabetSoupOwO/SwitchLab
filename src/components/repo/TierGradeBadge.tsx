import type { SwitchDerivedRatings } from '../../types/switch';

type TierGrade = NonNullable<SwitchDerivedRatings['tierGrade']>;

const TIER_TONES: Record<TierGrade, string> = {
  S: 'bg-cta text-cta-ink border-cta',
  'A+': 'bg-amber-soft text-amber-tint border-amber-mid',
  A: 'bg-amber-soft text-amber-tint border-amber-mid',
  'B+': 'bg-amber-soft/60 text-amber-accent border-amber-mid/60',
  B: 'bg-amber-soft/60 text-amber-accent border-amber-mid/60',
  C: 'bg-canvas text-ink-2 border-line-strong',
};

export function TierGradeBadge({ grade }: { grade: TierGrade }) {
  return (
    <span
      className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded border font-mono text-[11px] font-bold leading-none tabular-nums shrink-0 ${TIER_TONES[grade]}`}
    >
      {grade}
    </span>
  );
}
