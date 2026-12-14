import type {
  CaseDampenerVariant, FilmVariant, FoamVariant, LubeCompound, ModRackState,
  SpringArchitecture, SpringOilVariant, StabModDetail, TapeVariant,
} from '../types/switch';

export const LUBE_COMPOUNDS: Record<LubeCompound, { label: string; spec: string; lpfMult: number; scratchMult: number; bottomSoft: number }> = {
  'krytox-205g0': { label: 'Krytox GPL 205g0', spec: 'PFPE+PTFE · 520 cSt', lpfMult: 1.0, scratchMult: 0.88, bottomSoft: 1.0 },
  'tribosys-3203': { label: 'Tribosys 3203', spec: 'Thin Tactile · 140 cSt', lpfMult: 0.62, scratchMult: 0.72, bottomSoft: 0.68 },
  'tribosys-3204': { label: 'Tribosys 3204', spec: 'Medium Grease · 240 cSt', lpfMult: 0.82, scratchMult: 0.81, bottomSoft: 0.85 },
  'krytox-mix-70-30': { label: '205g0 + 105 (70/30)', spec: 'Custom Blend · 310 cSt', lpfMult: 0.88, scratchMult: 0.91, bottomSoft: 0.82 },
  'christo-111': { label: 'Christo-Lube MCG 111', spec: 'Fast Rebound · 185 cSt', lpfMult: 0.74, scratchMult: 0.85, bottomSoft: 0.76 },
  'loob-3g': { label: 'Loob-3G', spec: 'Viscous Thock · 610 cSt', lpfMult: 1.12, scratchMult: 0.92, bottomSoft: 1.14 },
};

export const SPRING_OILS: Record<SpringOilVariant, { label: string; spec: string; pingDamp: number }> = {
  'none': { label: 'Dry Unlubed Coils', spec: '0 cSt · Raw ping', pingDamp: 0 },
  'krytox-105': { label: 'Krytox GPL 105 (Bag)', spec: 'PFPE Oil · 522 cSt', pingDamp: 0.92 },
  'krytox-106': { label: 'Krytox GPL 106 (Heavy)', spec: 'PFPE Oil · 625 cSt', pingDamp: 0.97 },
  'super-lube': { label: 'Super Lube 51004', spec: 'Syn. PTFE · 68 cSt', pingDamp: 0.82 },
  'tx-oil': { label: 'TX Micro Spring Oil', spec: 'Thin Coat · 110 cSt', pingDamp: 0.86 },
};

export const FILM_VARIANTS: Record<FilmVariant, { label: string; spec: string; decayMult: number; qBoost: number }> = {
  'deskeys-poron-03': { label: 'Deskeys 0.30mm Poron', spec: 'Gasketed · Bass seal', decayMult: 0.80, qBoost: 0.7 },
  'tx-pc-015': { label: 'TX 0.15mm PC', spec: 'Rigid · Crisp snap', decayMult: 0.85, qBoost: 1.1 },
  'tx-clear-0125': { label: 'TX 0.125mm Clear', spec: 'Tight tolerance', decayMult: 0.88, qBoost: 0.9 },
  'kelowna-eva-03': { label: 'Kelowna 0.30mm EVA', spec: 'Midrange cushion', decayMult: 0.82, qBoost: 0.6 },
  'htv-pc-dual': { label: 'HTV + PC 0.15mm Dual', spec: 'Zero housing wobble', decayMult: 0.78, qBoost: 1.0 },
};

export const FOAM_VARIANTS: Record<FoamVariant, { label: string; spec: string; freqHz: number; q: number; gainMult: number }> = {
  'pe-sheet-05': { label: '0.5mm Classic PE Sheet', spec: 'Poppy 2.4 kHz peak', freqHz: 2380, q: 2.2, gainMult: 1.0 },
  'ixpe-05': { label: '0.5mm IXPE Switch Pad', spec: 'Creamy 1.9 kHz body', freqHz: 1920, q: 1.6, gainMult: 0.88 },
  'poron-le20-03': { label: '0.3mm Poron LE-20 Pad', spec: 'Muted clean damping', freqHz: 1450, q: 1.2, gainMult: 0.62 },
  'eva-pad-05': { label: '0.5mm EVA Foam Pad', spec: 'Punchy mid-clack', freqHz: 2650, q: 1.8, gainMult: 0.84 },
  'pc-pad': { label: 'KBDFans PC Switch Pad', spec: 'Glassy upper snap', freqHz: 3100, q: 2.0, gainMult: 0.92 },
};

export const CASE_DAMPENERS: Record<CaseDampenerVariant, { label: string; spec: string; wetMult: number; subBias: number }> = {
  'poron-le20': { label: 'Rogers Poron LE-20', spec: 'Open-cell · 320 kg/m³', wetMult: 0.95, subBias: 2 },
  'silicone-20a': { label: 'Cast Silicone (Shore 20A)', spec: 'Dense · Deadens hollow', wetMult: 0.58, subBias: 5 },
  'polyfil': { label: 'Poly-Fil Batting', spec: 'Lofty · Preserves flex', wetMult: 0.84, subBias: 3 },
  'kilmat-butyl': { label: 'Kilmat 80mil Butyl', spec: 'Mass-loader · Zero ping', wetMult: 0.65, subBias: 4 },
  'sorbothane-50': { label: 'Sorbothane 50 Duro', spec: 'Viscoelastic · Ultra-dry', wetMult: 0.45, subBias: 6 },
};

export const TAPE_VARIANTS: Record<TapeVariant, { label: string; spec: string; freqHz: number; gainMult: number }> = {
  'blue-2090': { label: '3M 2090 Blue Painter', spec: 'Classic 310 Hz thock', freqHz: 310, gainMult: 1.0 },
  'green-233': { label: 'Scotch 233+ Green', spec: 'Dense 275 Hz low-mid', freqHz: 275, gainMult: 1.12 },
  'tesa-cloth': { label: 'Tesa Cloth Harness', spec: 'Warm 390 Hz organic', freqHz: 390, gainMult: 0.92 },
  'kapton-poly': { label: 'Kapton Polyimide Film', spec: 'Crisp 520 Hz reflection', freqHz: 520, gainMult: 0.82 },
};

export const SPRING_ARCHS: Record<SpringArchitecture, { label: string; spec: string; upPitchMult: number; preloadBias: number }> = {
  'stock-14mm': { label: 'Stock Single (14mm)', spec: 'Linear standard ramp', upPitchMult: 1.0, preloadBias: 0 },
  'tx-long-16mm': { label: 'TX Long (16mm)', spec: 'Slow-curve · +20% start', upPitchMult: 1.06, preloadBias: 4 },
  'sprit-prog': { label: 'SPRiT Progressive', spec: 'Light top / firm bottom', upPitchMult: 0.96, preloadBias: -3 },
  'dual-stage-18mm': { label: 'Dual-Stage (18mm)', spec: 'Snappy return · +30% top', upPitchMult: 1.12, preloadBias: 6 },
  'triple-stage-22mm': { label: 'Triple-Stage (22mm)', spec: 'Hyper-snappy upstroke', upPitchMult: 1.18, preloadBias: 9 },
};

export const STAB_MOD_DETAILS: Record<StabModDetail, { label: string; spec: string; rattleDamp: number }> = {
  'stock-wire': { label: 'Unmodded Stock Wire', spec: 'Raw tolerance tick', rattleDamp: 0 },
  'xht-bdz-205g0': { label: 'XHT-BDZ + 205g0', spec: 'Zero wire tick · Thick', rattleDamp: 0.95 },
  'holee-bandaid': { label: 'Holee Mod + 205g0', spec: 'Cushioned stem wire', rattleDamp: 0.9 },
  'plumbers-ptfe': { label: "Plumber's PTFE Tape", spec: 'Crisp dry tolerance fix', rattleDamp: 0.85 },
  'dielectric-krytox': { label: 'Permatex + 205g0', spec: 'Heavy wire dampening', rattleDamp: 0.88 },
};

export function resolveOverkillMods(mods: ModRackState) {
  const lube = LUBE_COMPOUNDS[mods.lubeCompound || 'krytox-205g0'];
  const springOil = SPRING_OILS[mods.springOil || 'none'];
  const film = FILM_VARIANTS[mods.filmVariant || 'deskeys-poron-03'];
  const foam = FOAM_VARIANTS[mods.foamVariant || 'pe-sheet-05'];
  const dampener = CASE_DAMPENERS[mods.caseDampenerVariant || 'poron-le20'];
  const tape = TAPE_VARIANTS[mods.tapeVariant || 'blue-2090'];
  const springArch = SPRING_ARCHS[mods.springArchitecture || 'stock-14mm'];
  const stabDetail = STAB_MOD_DETAILS[mods.stabModDetail || 'xht-bdz-205g0'];
  const forceBreakPingMult = mods.forceBreakMod ? 0.35 : 1.0;
  return { lube, springOil, film, foam, dampener, tape, springArch, stabDetail, forceBreakPingMult };
}
