import type { ModRackState } from '../types/switch';
import { DEFAULT_MOD_RACK } from './modPresets';

export type SurpriseSpiceTier = 'cool' | 'unusual' | 'wacky';

export interface SurpriseModRecipe {
  id: string;
  name: string;
  tier: SurpriseSpiceTier;
  summary: string;
  mods: ModRackState;
}

export const SURPRISE_MOD_POOL: SurpriseModRecipe[] = [
  {
    id: 'brass-glass-pop',
    name: 'Brass + PC Pad Glass Pop',
    tier: 'cool',
    summary: 'Crisp brass plate paired with glassy PC switch pads and thin Tribosys 3203.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 85, lube205g0: 40, tapeMod: 1, switchFilm: true, caseFoam: 35,
      plateMaterial: 'brass', keycapProfile: 'abs-cherry', mountStyle: 'top',
      springSwapWeight: 58, stabTuning: 'tuned', forceBreakMod: true,
      lubeCompound: 'tribosys-3203', foamVariant: 'pc-pad', tapeVariant: 'kapton-poly',
      filmVariant: 'tx-pc-015', springOil: 'tx-oil', springArchitecture: 'tx-long-16mm',
    },
  },
  {
    id: 'vintage-cloth-typewriter',
    name: 'Tesa Cloth Vintage Typewriter',
    tier: 'unusual',
    summary: 'Organic Tesa cloth tape with lofty Poly-Fil batting and tall MT3 PBT caps.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 25, lube205g0: 65, tapeMod: 2, switchFilm: true, caseFoam: 75,
      plateMaterial: 'fr4', keycapProfile: 'pbt-mt3', mountStyle: 'o-ring',
      springSwapWeight: 63, stabTuning: 'tuned', forceBreakMod: true,
      lubeCompound: 'christo-111', foamVariant: 'ixpe-05', caseDampenerVariant: 'polyfil',
      tapeVariant: 'tesa-cloth', springOil: 'super-lube', springArchitecture: 'sprit-prog',
    },
  },
  {
    id: 'kilmat-stealth-lab',
    name: 'Kilmat Mass-Loaded Stealth',
    tier: 'unusual',
    summary: 'Heavy 80mil butyl case mass + Sorbothane energy sink for zero hollow echo.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 15, lube205g0: 95, tapeMod: 0, switchFilm: true, caseFoam: 95,
      plateMaterial: 'pom', keycapProfile: 'pom-oem', mountStyle: 'gasket',
      springSwapWeight: 60, stabTuning: 'tuned', forceBreakMod: true,
      lubeCompound: 'loob-3g', foamVariant: 'poron-le20-03', caseDampenerVariant: 'kilmat-butyl',
      filmVariant: 'htv-pc-dual', springOil: 'krytox-106',
    },
  },
  {
    id: 'pp-sa-subwoofer',
    name: 'PP + SA Deep Subwoofer',
    tier: 'cool',
    summary: 'Soft polypropylene plate, tall hollow SA keycaps, and 3-layer green tape warmth.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 55, lube205g0: 85, tapeMod: 3, switchFilm: true, caseFoam: 80,
      plateMaterial: 'pp', keycapProfile: 'abs-sa', mountStyle: 'gasket',
      springSwapWeight: 67, stabTuning: 'tuned', forceBreakMod: true,
      lubeCompound: 'krytox-mix-70-30', foamVariant: 'ixpe-05', caseDampenerVariant: 'silicone-20a',
      tapeVariant: 'green-233', springOil: 'krytox-105', springArchitecture: 'tx-long-16mm',
    },
  },
  {
    id: 'quad-tape-brass-cannon',
    name: 'Quad-Tape Brass Cannon',
    tier: 'wacky',
    summary: 'Empty tray-mount aluminum cavity, 4 layers of Kapton tape, unlubed springs, brass plate.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 95, lube205g0: 10, tapeMod: 4, switchFilm: false, caseFoam: 0,
      plateMaterial: 'brass', keycapProfile: 'abs-sa', mountStyle: 'tray',
      springSwapWeight: 85, stabTuning: 'rattle', forceBreakMod: false,
      foamVariant: 'eva-pad-05', tapeVariant: 'kapton-poly', springOil: 'none',
      springArchitecture: 'triple-stage-22mm', stabModDetail: 'stock-wire',
    },
  },
  {
    id: 'feather-tap-skyscraper',
    name: '28g Feather-Tap Skyscraper',
    tier: 'wacky',
    summary: 'Ultra-light 28g progressive springs lifting massive PBT MT3 keycaps with max PE pop.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 100, lube205g0: 55, tapeMod: 2, switchFilm: true, caseFoam: 20,
      plateMaterial: 'carbon-fiber', keycapProfile: 'pbt-mt3', mountStyle: 'o-ring',
      springSwapWeight: 28, stabTuning: 'tuned', forceBreakMod: true,
      foamVariant: 'pe-sheet-05', tapeVariant: 'blue-2090', springOil: 'tx-oil',
      springArchitecture: 'sprit-prog',
    },
  },
  {
    id: 'anvil-tank-100g',
    name: '100g Triple-Stage Anvil',
    tier: 'wacky',
    summary: 'Brick-heavy 100g triple-stage springs on unfoamed aluminum with viscous Loob-3G.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 0, lube205g0: 95, tapeMod: 3, switchFilm: true, caseFoam: 10,
      plateMaterial: 'aluminum', keycapProfile: 'abs-cherry', mountStyle: 'top',
      springSwapWeight: 100, stabTuning: 'factory', forceBreakMod: false,
      lubeCompound: 'loob-3g', tapeVariant: 'green-233', springOil: 'krytox-106',
      springArchitecture: 'triple-stage-22mm', filmVariant: 'htv-pc-dual',
    },
  },
  {
    id: 'marshmallow-void',
    name: 'Triple-Damped Marshmallow',
    tier: 'wacky',
    summary: '100% Sorbothane + 100% Poron switch pad + thick 205g0 dampening for cloud-soft muted taps.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 100, lube205g0: 100, tapeMod: 0, switchFilm: true, caseFoam: 100,
      plateMaterial: 'pp', keycapProfile: 'pom-oem', mountStyle: 'gasket',
      springSwapWeight: 45, stabTuning: 'tuned', forceBreakMod: true,
      lubeCompound: 'loob-3g', foamVariant: 'poron-le20-03', caseDampenerVariant: 'sorbothane-50',
      filmVariant: 'deskeys-poron-03', springOil: 'krytox-106',
    },
  },
];

export const PLAYGROUND_MOD_TASTERS: SurpriseModRecipe[] = [
  {
    id: 'taster-stock',
    name: 'Stock Raw',
    tier: 'cool',
    summary: 'Alu top-mount, zero foam or lube — honest switch baseline.',
    mods: { ...DEFAULT_MOD_RACK, bypassed: false },
  },
  {
    id: 'taster-pe-marbly',
    name: 'PE Marbly Pop',
    tier: 'cool',
    summary: 'Gasket PC plate + 90% PE sheet + 2-layer blue tape raindrop pop.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 90, lube205g0: 75, tapeMod: 2, switchFilm: true, caseFoam: 60,
      plateMaterial: 'polycarbonate', keycapProfile: 'pbt-cherry', mountStyle: 'gasket',
      stabTuning: 'tuned', springOil: 'krytox-105', foamVariant: 'pe-sheet-05',
    },
  },
  {
    id: 'taster-sub-thock',
    name: 'Deep Thock',
    tier: 'cool',
    summary: 'PP plate + tall SA caps + 3-layer green tape + silicone dampener.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 40, lube205g0: 90, tapeMod: 3, switchFilm: true, caseFoam: 90,
      plateMaterial: 'pp', keycapProfile: 'abs-sa', mountStyle: 'gasket',
      springSwapWeight: 67, stabTuning: 'tuned', forceBreakMod: true,
      foamVariant: 'ixpe-05', caseDampenerVariant: 'silicone-20a', tapeVariant: 'green-233',
    },
  },
  {
    id: 'taster-alu-clack',
    name: 'O-Ring Clack',
    tier: 'unusual',
    summary: 'O-ring Alu + thin ABS Cherry + Tribosys 3203 + zero foam snap.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 0, lube205g0: 40, tapeMod: 0, switchFilm: true, caseFoam: 10,
      plateMaterial: 'aluminum', keycapProfile: 'abs-cherry', mountStyle: 'o-ring',
      stabTuning: 'tuned', forceBreakMod: true, lubeCompound: 'tribosys-3203',
      filmVariant: 'tx-pc-015', springOil: 'tx-oil',
    },
  },
  {
    id: 'taster-whisper',
    name: 'Studio Whisper',
    tier: 'unusual',
    summary: 'POM plate + Sorbothane + Loob-3G heavy damping for late-night typing.',
    mods: {
      ...DEFAULT_MOD_RACK,
      peFoam: 20, lube205g0: 100, tapeMod: 0, switchFilm: true, caseFoam: 100,
      plateMaterial: 'pom', keycapProfile: 'pom-oem', mountStyle: 'gasket',
      stabTuning: 'tuned', forceBreakMod: true, lubeCompound: 'loob-3g',
      foamVariant: 'poron-le20-03', caseDampenerVariant: 'sorbothane-50', springOil: 'krytox-106',
    },
  },
  {
    id: 'taster-chaos',
    name: 'Wacky Brass Cannon',
    tier: 'wacky',
    summary: 'Hollow tray Brass + 4L Kapton tape + heavy triple-stage + rattle stabs.',
    mods: { ...SURPRISE_MOD_POOL[4].mods },
  },
];
