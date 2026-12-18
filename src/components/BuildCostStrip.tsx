import { useMemo } from 'react';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { estimateModsConfigCost, predictBuildCost } from '../utils/costPredictor';
import { CostTierBadge } from './CostTierBadge';

interface BuildCostStripProps {
  sw?: SwitchProfile;
  mods: ModRackState;
  variant?: 'spotlight' | 'rack';
}

export function BuildCostStrip({ sw, mods, variant = 'spotlight' }: BuildCostStripProps) {
  const prediction = useMemo(() => (sw ? predictBuildCost(sw, mods) : null), [sw, mods]);
  const modsOnly = useMemo(() => (sw ? null : estimateModsConfigCost(mods)), [sw, mods]);

  const drivers = prediction ? prediction.drivers : modsOnly?.drivers || [];

  if (variant === 'rack') {
    return (
      <div className="p-2.5 rounded-md bg-canvas border border-line space-y-1.5 text-xs min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <span className="font-medium text-ink">Estimated Cost Tier</span>
          {prediction ? (
            <CostTierBadge cost={prediction.totalTier} prefix="Total:" />
          ) : modsOnly ? (
            <CostTierBadge cost={modsOnly.tier} prefix="Config:" />
          ) : null}
        </div>
        {prediction && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] min-w-0">
            <CostTierBadge cost={prediction.switchTier} prefix="Switch:" />
            <CostTierBadge cost={prediction.modsTier} prefix="Mods/Board:" />
          </div>
        )}
        <div className="text-[11px] text-muted leading-snug break-words">
          Drivers: <span className="text-ink-3">{drivers.join(' · ')}</span>
        </div>
      </div>
    );
  }

  if (!prediction) return null;

  return (
    <div className="px-3.5 py-2.5 rounded-md bg-canvas border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs min-w-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
        <span className="font-medium text-ink">Estimated Cost Tier</span>
        <CostTierBadge cost={prediction.switchTier} prefix="Switch:" />
        <CostTierBadge cost={prediction.modsTier} prefix="Config/Mods:" />
        <CostTierBadge cost={prediction.totalTier} prefix="Build Total:" />
      </div>
      <div className="text-[11px] text-muted leading-snug break-words min-w-0">
        Drivers: <span className="text-ink-3">{prediction.drivers.join(' · ')}</span>
      </div>
    </div>
  );
}
