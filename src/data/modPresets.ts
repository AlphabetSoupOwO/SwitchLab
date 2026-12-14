import type { ModRackState } from '../types/switch';

export const DEFAULT_MOD_RACK: ModRackState = {
  bypassed: false,
  peFoam: 0,
  lube205g0: 0,
  tapeMod: 0,
  switchFilm: false,
  caseFoam: 25,
  plateMaterial: 'aluminum',
  keycapProfile: 'pbt-cherry',
  mountStyle: 'top',
  springSwapWeight: null,
  stabTuning: 'factory',
  forceBreakMod: false,
  springOil: 'none',
  foamVariant: 'pe-sheet-05',
  lubeCompound: 'krytox-205g0',
  filmVariant: 'deskeys-poron-03',
  caseDampenerVariant: 'poron-le20',
  tapeVariant: 'blue-2090',
  springArchitecture: 'stock-14mm',
  stabModDetail: 'stock-wire',
};

export const BUILT_IN_MOD_PRESETS: Array<{ id: string; name: string; description: string; mods: ModRackState }> = [
  {
    id: 'stock-raw',
    name: 'Stock Reference',
    description: 'Zero foam or lube on an aluminum top mount for honest switch character.',
    mods: { ...DEFAULT_MOD_RACK },
  },
  {
    id: 'pe-marbly',
    name: 'PE Foam + Gasket Marbly',
    description: 'Poppy 2.4 kHz PE foam shelf, gasket softness, 2-layer tape, and tuned stabs.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 85, lube205g0: 75, tapeMod: 2, switchFilm: true, caseFoam: 60,
      plateMaterial: 'polycarbonate', keycapProfile: 'pbt-cherry', mountStyle: 'gasket', stabTuning: 'tuned',
      springOil: 'krytox-105', foamVariant: 'pe-sheet-05', stabModDetail: 'xht-bdz-205g0',
    },
  },
  {
    id: 'deep-thock',
    name: 'Deep PP / POM Thock',
    description: 'Gasket PP plate, tall SA caps, 3 tape layers, 67g long springs, and silicone dampening.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 35, lube205g0: 90, tapeMod: 3, switchFilm: true, caseFoam: 90,
      plateMaterial: 'pp', keycapProfile: 'abs-sa', mountStyle: 'gasket', springSwapWeight: 67, stabTuning: 'tuned',
      forceBreakMod: true, springOil: 'krytox-106', foamVariant: 'ixpe-05', caseDampenerVariant: 'silicone-20a',
      springArchitecture: 'tx-long-16mm', stabModDetail: 'holee-bandaid',
    },
  },
  {
    id: 'gmk-alu-clack',
    name: 'GMK O-Ring Alu Clack',
    description: 'Classic ABS Cherry caps on O-ring mounted aluminum with force-break and Tribosys 3203.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 0, lube205g0: 45, tapeMod: 0, switchFilm: true, caseFoam: 15,
      plateMaterial: 'aluminum', keycapProfile: 'abs-cherry', mountStyle: 'o-ring', springSwapWeight: 62, stabTuning: 'tuned',
      forceBreakMod: true, springOil: 'tx-oil', lubeCompound: 'tribosys-3203', filmVariant: 'tx-pc-015',
      springArchitecture: 'tx-long-16mm', stabModDetail: 'xht-bdz-205g0',
    },
  },
  {
    id: 'ixpe-creamy',
    name: 'IXPE + Poly-Fil Creamy',
    description: 'Silky 0.5mm IXPE switch pads, FR4 plate, and lofty Poly-Fil case fill.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 70, lube205g0: 80, tapeMod: 1, switchFilm: true, caseFoam: 70,
      plateMaterial: 'fr4', keycapProfile: 'pbt-cherry', mountStyle: 'gasket', stabTuning: 'tuned',
      forceBreakMod: true, springOil: 'krytox-105', foamVariant: 'ixpe-05', caseDampenerVariant: 'polyfil',
      lubeCompound: 'tribosys-3204',
    },
  },
  {
    id: 'cf-brass-snappy',
    name: 'Carbon Fiber Snappy',
    description: 'No-foam Carbon Fiber top mount, 55g dual-stage springs, and TX 0.15mm PC films.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 0, lube205g0: 30, tapeMod: 0, switchFilm: true, caseFoam: 0,
      plateMaterial: 'carbon-fiber', keycapProfile: 'abs-cherry', mountStyle: 'top', springSwapWeight: 55, stabTuning: 'tuned',
      forceBreakMod: true, springOil: 'super-lube', filmVariant: 'tx-pc-015', springArchitecture: 'dual-stage-18mm',
    },
  },
];
