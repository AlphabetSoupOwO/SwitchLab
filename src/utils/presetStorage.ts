import { DEFAULT_MOD_RACK } from '../data/switches';
import type { CompareState, ModRackState, SavedModPreset } from '../types/switch';

const KEYS = {
  favorites: 'switchlab_favorites_v1',
  presets: 'switchlab_mod_presets_v1',
  compare: 'switchlab_compare_v1',
  activeMods: 'switchlab_active_mods_v1',
  playgroundCompare: 'switchlab_playground_compare_v1',
};

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.favorites);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]) {
  try {
    localStorage.setItem(KEYS.favorites, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadSavedPresets(): SavedModPreset[] {
  try {
    const raw = localStorage.getItem(KEYS.presets);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is SavedModPreset => Boolean(p && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string'))
      .map((p) => ({ ...p, mods: { ...DEFAULT_MOD_RACK, ...(p.mods || {}) } }));
  } catch {
    return [];
  }
}

export function saveModPresets(presets: SavedModPreset[]) {
  try {
    localStorage.setItem(KEYS.presets, JSON.stringify(presets));
  } catch {
    // ignore
  }
}

export function loadActiveMods(): ModRackState {
  try {
    const raw = localStorage.getItem(KEYS.activeMods);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_MOD_RACK, ...parsed } : DEFAULT_MOD_RACK;
  } catch {
    return DEFAULT_MOD_RACK;
  }
}

export function saveActiveMods(mods: ModRackState) {
  try {
    localStorage.setItem(KEYS.activeMods, JSON.stringify(mods));
  } catch {
    // ignore
  }
}

export function loadCompareState(fallbackA: string, fallbackB: string): CompareState {
  const fallback: CompareState = {
    slotAId: fallbackA,
    slotBId: fallbackB,
    providerAId: 'keybumps-studio',
    providerBId: 'keybumps-studio',
    lockSameProvider: true,
  };
  try {
    const raw = localStorage.getItem(KEYS.compare);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function saveCompareState(state: CompareState) {
  try {
    localStorage.setItem(KEYS.compare, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadPlaygroundCompareIds(fallbackIds: string[]): string[] {
  try {
    const raw = localStorage.getItem(KEYS.playgroundCompare);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed)) {
      const clean = Array.from(new Set(parsed.filter((x): x is string => typeof x === 'string'))).slice(0, 6);
      if (clean.length > 0) return clean;
    }
  } catch {
    // ignore
  }
  return fallbackIds.slice(0, 6);
}

export function savePlaygroundCompareIds(ids: string[]) {
  try {
    localStorage.setItem(KEYS.playgroundCompare, JSON.stringify(Array.from(new Set(ids)).slice(0, 6)));
  } catch {
    // ignore
  }
}
