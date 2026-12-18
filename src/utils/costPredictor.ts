import type { ModRackState, SwitchProfile } from '../types/switch';

export type CostTierNumber = 1 | 2 | 3 | 4 | 5;

export interface CostTierSummary {
  tier: CostTierNumber;
  symbols: '$' | '$$' | '$$$' | '$$$$' | '$$$$$';
  label: 'Budget' | 'Value' | 'Mid-Range' | 'Enthusiast' | 'Boutique';
  textClass: string;
}

export interface BuildCostPrediction {
  switchTier: CostTierSummary;
  modsTier: CostTierSummary;
  totalTier: CostTierSummary;
  modsActive: boolean;
  drivers: string[];
}

const TIERS: Record<CostTierNumber, CostTierSummary> = {
  1: { tier: 1, symbols: '$', label: 'Budget', textClass: 'text-muted' },
  2: { tier: 2, symbols: '$$', label: 'Value', textClass: 'text-ink-2' },
  3: { tier: 3, symbols: '$$$', label: 'Mid-Range', textClass: 'text-amber-accent' },
  4: { tier: 4, symbols: '$$$$', label: 'Enthusiast', textClass: 'text-amber-tint' },
  5: { tier: 5, symbols: '$$$$$', label: 'Boutique', textClass: 'text-amber-tint font-bold' },
};

const PLATE_WEIGHT: Record<ModRackState['plateMaterial'], [number, string?]> = {
  polycarbonate: [0.35],
  pp: [0.35],
  fr4: [0.4],
  pom: [0.55],
  aluminum: [0.7],
  'carbon-fiber': [1.15, 'Carbon Fiber Plate'],
  brass: [1.65, 'Brass Plate'],
};

const KEYCAP_WEIGHT: Record<ModRackState['keycapProfile'], [number, string?]> = {
  'pom-oem': [0.35],
  'pbt-cherry': [0.65],
  'pbt-mt3': [1.3, 'PBT MT3 Caps'],
  'abs-cherry': [1.75, 'ABS Cherry Caps'],
  'abs-sa': [2.1, 'ABS SA Caps'],
};

const MOUNT_WEIGHT: Record<ModRackState['mountStyle'], [number, string?]> = {
  tray: [0.2],
  'o-ring': [0.55],
  top: [1.1, 'Top-Mount Case'],
  gasket: [1.45, 'Gasket-Mount Case'],
};

function inferSwitchCostWeight(sw: SwitchProfile): { tier: CostTierNumber; weight: number } {
  const p = sw.pricePerSwitchUsd;
  if (typeof p === 'number' && Number.isFinite(p) && p > 0) {
    if (p <= 0.32) return { tier: 1, weight: 0.9 };
    if (p <= 0.48) return { tier: 2, weight: 1.6 };
    if (p <= 0.65) return { tier: 3, weight: 2.4 };
    if (p <= 0.88) return { tier: 4, weight: 3.3 };
    return { tier: 5, weight: 4.1 };
  }
  const lower = `${sw.brand} ${sw.name} ${sw.stemMaterial} ${sw.bottomHousing}`.toLowerCase();
  if (/zeal|nixie|tealio|sakurio|roselio|zilent|topre|realforce/.test(lower)) return { tier: 5, weight: 4.1 };
  if (/holy panda|gazzew|boba|oil king|black ink|ink v2|banana split|tangerine|prevail|epsilon|nixdork/.test(lower)) return { tier: 4, weight: 3.3 };
  if (/alpaca|cherry|novelkeys|cream|wuque|ws |hmx|bsun|keygeek|swk|vertex|everglide|durock|jwk|silent/.test(lower)) return { tier: 3, weight: 2.4 };
  if (/akko|ktt|outemu|milky|leobog/.test(lower)) return { tier: 1, weight: 0.9 };
  return { tier: 2, weight: 1.6 };
}

const SWITCH_COST_CACHE = new WeakMap<SwitchProfile, CostTierSummary>();

export function estimateSwitchCostTier(sw: SwitchProfile): CostTierSummary {
  const cached = SWITCH_COST_CACHE.get(sw);
  if (cached) return cached;
  const tier = TIERS[inferSwitchCostWeight(sw).tier];
  SWITCH_COST_CACHE.set(sw, tier);
  return tier;
}

export function estimateModsConfigCost(mods: ModRackState): { tier: CostTierSummary; score: number; drivers: string[] } {
  if (mods.bypassed) return { tier: TIERS[1], score: 0, drivers: ['Stock (Bypassed)'] };

  const weightedDrivers: Array<{ weight: number; label: string }> = [];
  const add = (w: number, label?: string) => {
    if (label && w >= 0.4) weightedDrivers.push({ weight: w, label });
    return w;
  };

  let score = 0;
  const [plateW, plateLbl] = PLATE_WEIGHT[mods.plateMaterial];
  score += add(plateW, plateLbl);
  const [capW, capLbl] = KEYCAP_WEIGHT[mods.keycapProfile];
  score += add(capW, capLbl);
  const [mountW, mountLbl] = MOUNT_WEIGHT[mods.mountStyle];
  score += add(mountW, mountLbl);

  if (mods.peFoam > 0) {
    const fw = mods.foamVariant === 'pc-pad' ? 0.55 : mods.foamVariant === 'poron-le20-03' ? 0.45 : mods.foamVariant === 'ixpe-05' ? 0.3 : mods.foamVariant === 'eva-pad-05' ? 0.25 : 0.15;
    score += add(fw, mods.foamVariant === 'pc-pad' ? 'PC Switch Pads' : 'Switch Pads');
  }
  if (mods.lube205g0 > 0) {
    const lw = mods.lubeCompound === 'krytox-mix-70-30' ? 0.88 : !mods.lubeCompound || mods.lubeCompound === 'krytox-205g0' ? 0.68 : mods.lubeCompound.startsWith('tribosys') ? 0.55 : 0.45;
    score += add(lw, mods.lubeCompound === 'krytox-mix-70-30' ? 'Krytox 70/30 Lube' : 'Hand Lube');
  }
  if (mods.switchFilm) {
    const filmW = mods.filmVariant === 'htv-pc-dual' ? 0.45 : !mods.filmVariant || mods.filmVariant === 'deskeys-poron-03' ? 0.38 : mods.filmVariant === 'kelowna-eva-03' ? 0.2 : 0.3;
    score += add(filmW, 'Switch Films');
  }
  if (mods.caseFoam > 0) {
    const cw = mods.caseDampenerVariant === 'sorbothane-50' ? 1.0 : mods.caseDampenerVariant === 'silicone-20a' ? 0.7 : !mods.caseDampenerVariant || mods.caseDampenerVariant === 'poron-le20' ? 0.45 : mods.caseDampenerVariant === 'kilmat-butyl' ? 0.35 : 0.1;
    score += add(cw, mods.caseDampenerVariant === 'sorbothane-50' ? 'Sorbothane Fill' : mods.caseDampenerVariant === 'silicone-20a' ? 'Silicone Pour' : 'Case Dampener');
  }
  if (mods.tapeMod > 0) {
    score += add(mods.tapeVariant === 'kapton-poly' ? 0.32 : mods.tapeVariant === 'tesa-cloth' ? 0.18 : 0.08);
  }
  if (mods.springSwapWeight !== null) score += add(0.42, 'Spring Swap');
  if (mods.springArchitecture && mods.springArchitecture !== 'stock-14mm') {
    const swW = mods.springArchitecture === 'triple-stage-22mm' ? 0.6 : mods.springArchitecture === 'sprit-prog' ? 0.55 : mods.springArchitecture === 'dual-stage-18mm' ? 0.45 : 0.35;
    score += add(swW, 'Custom Springs');
  }
  if (mods.springOil && mods.springOil !== 'none') {
    score += add(mods.springOil === 'krytox-105' || mods.springOil === 'krytox-106' ? 0.4 : 0.2, 'Spring Oil');
  }
  if (mods.stabTuning === 'tuned') score += add(0.48, 'Tuned Stabs');
  else if (mods.stabTuning === 'factory') score += 0.1;
  if (mods.stabModDetail && mods.stabModDetail !== 'stock-wire') {
    const stW = mods.stabModDetail === 'xht-bdz-205g0' ? 0.5 : mods.stabModDetail === 'dielectric-krytox' ? 0.3 : mods.stabModDetail === 'holee-bandaid' ? 0.2 : 0.1;
    score += add(stW, mods.stabModDetail === 'xht-bdz-205g0' ? 'XHT-BDZ Stab Lube' : undefined);
  }
  if (mods.forceBreakMod) score += 0.08;

  const tierNum: CostTierNumber = score < 1.85 ? 1 : score < 3.1 ? 2 : score < 4.55 ? 3 : score < 6.0 ? 4 : 5;
  const drivers = weightedDrivers.sort((a, b) => b.weight - a.weight).slice(0, 3).map((d) => d.label);
  return { tier: TIERS[tierNum], score, drivers };
}

export function predictBuildCost(sw: SwitchProfile, mods: ModRackState): BuildCostPrediction {
  const swCost = inferSwitchCostWeight(sw);
  const switchTier = TIERS[swCost.tier];
  const modRes = estimateModsConfigCost(mods);
  const totalScore = swCost.weight + modRes.score;
  const totalTierNum: CostTierNumber = totalScore < 2.6 ? 1 : totalScore < 4.4 ? 2 : totalScore < 6.6 ? 3 : totalScore < 8.9 ? 4 : 5;
  const drivers = [...(swCost.tier >= 4 ? [`${switchTier.label} Switch`] : []), ...modRes.drivers].slice(0, 3);
  return {
    switchTier,
    modsTier: modRes.tier,
    totalTier: TIERS[totalTierNum],
    modsActive: !mods.bypassed,
    drivers: drivers.length > 0 ? drivers : ['Baseline Stock Build'],
  };
}
