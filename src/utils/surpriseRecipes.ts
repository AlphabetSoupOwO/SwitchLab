import {
  CASE_DAMPENERS, FILM_VARIANTS, FOAM_VARIANTS, LUBE_COMPOUNDS,
  SPRING_ARCHS, SPRING_OILS, STAB_MOD_DETAILS, TAPE_VARIANTS,
} from '../data/advancedModCatalog';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import { SURPRISE_MOD_POOL, type SurpriseModRecipe, type SurpriseSpiceTier } from '../data/surpriseModPool';
import type { KeycapProfile, ModRackState, MountStyle, PlateMaterial, StabTuning, SwitchProfile } from '../types/switch';

const PLATES: PlateMaterial[] = ['polycarbonate', 'fr4', 'aluminum', 'brass', 'pom', 'carbon-fiber', 'pp'];
const CAPS: KeycapProfile[] = ['pbt-cherry', 'abs-cherry', 'abs-sa', 'pom-oem', 'pbt-mt3'];
const MOUNTS: MountStyle[] = ['gasket', 'top', 'tray', 'o-ring'];
const STABS: StabTuning[] = ['rattle', 'factory', 'tuned'];
const SPRINGS: Array<number | null> = [null, 28, 38, 45, 55, 62, 67, 78, 92, 100];

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const keys = <T extends string>(rec: Record<T, unknown>): T[] => Object.keys(rec) as T[];

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getSwitchOfTheDay(switches: SwitchProfile[], date = new Date()): {
  sw: SwitchProfile;
  recipe: SurpriseModRecipe;
  dateKey: string;
} {
  const dateKey = getLocalDateKey(date);
  const swIdx = hashSeed(`sotd:${dateKey}`) % Math.max(1, switches.length);
  const recIdx = hashSeed(`sotd-mod:${dateKey}`) % SURPRISE_MOD_POOL.length;
  return {
    sw: switches[swIdx] || switches[0],
    recipe: SURPRISE_MOD_POOL[recIdx],
    dateKey,
  };
}

export function pickRandomSwitches(
  switches: SwitchProfile[],
  count: number,
  excludeIds: string[] = []
): SwitchProfile[] {
  const safeCount = Math.max(1, Math.min(switches.length, count));
  const preferred = switches.filter((s) => !excludeIds.includes(s.id));
  const pool = [...(preferred.length >= safeCount ? preferred : switches)];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, safeCount);
}

export function generateSurpriseModRecipe(): SurpriseModRecipe {
  if (Math.random() < 0.62) {
    const chosen = pick(SURPRISE_MOD_POOL);
    return { ...chosen, mods: { ...chosen.mods } };
  }

  const plateMaterial = pick(PLATES);
  const keycapProfile = pick(CAPS);
  const mountStyle = pick(MOUNTS);
  const springSwapWeight = pick(SPRINGS);
  const tapeMod = pick([0, 1, 2, 3, 4]);
  const peFoam = pick([0, 20, 50, 80, 100]);
  const lube205g0 = pick([0, 25, 60, 85, 100]);
  const caseFoam = pick([0, 15, 50, 85, 100]);
  const stabTuning = pick(STABS);
  const forceBreakMod = Math.random() > 0.45;
  const switchFilm = Math.random() > 0.35;

  const isExtreme =
    tapeMod >= 4 || stabTuning === 'rattle' ||
    (springSwapWeight !== null && (springSwapWeight <= 38 || springSwapWeight >= 90)) ||
    (mountStyle === 'tray' && plateMaterial === 'brass' && caseFoam === 0);

  const tier: SurpriseSpiceTier = isExtreme ? 'wacky' : (tapeMod === 3 || peFoam === 100 || plateMaterial === 'pp') ? 'unusual' : 'cool';
  const mods: ModRackState = {
    ...DEFAULT_MOD_RACK,
    bypassed: false,
    peFoam,
    lube205g0,
    tapeMod,
    switchFilm,
    caseFoam,
    plateMaterial,
    keycapProfile,
    mountStyle,
    springSwapWeight,
    stabTuning,
    forceBreakMod,
    lubeCompound: pick(keys(LUBE_COMPOUNDS)),
    springOil: pick(keys(SPRING_OILS)),
    filmVariant: pick(keys(FILM_VARIANTS)),
    foamVariant: pick(keys(FOAM_VARIANTS)),
    caseDampenerVariant: pick(keys(CASE_DAMPENERS)),
    tapeVariant: pick(keys(TAPE_VARIANTS)),
    springArchitecture: pick(keys(SPRING_ARCHS)),
    stabModDetail: stabTuning === 'rattle' ? 'stock-wire' : pick(keys(STAB_MOD_DETAILS)),
  };

  const springTag = springSwapWeight ? `${springSwapWeight}g` : 'Stock Spring';
  const labelPrefix = tier === 'wacky' ? 'Wild Blend' : tier === 'unusual' ? 'Lab Mix' : 'Studio Oddity';
  return {
    id: `wild-${Date.now()}`,
    name: `${labelPrefix}: ${plateMaterial.toUpperCase()} + ${keycapProfile.split('-')[1]?.toUpperCase() || keycapProfile}`,
    tier,
    summary: `${mountStyle} mount · ${tapeMod}L tape · ${peFoam}% pad · ${springTag}${stabTuning === 'rattle' ? ' · spicy stabs' : ''}.`,
    mods,
  };
}
