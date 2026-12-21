import type { BracketCustomPreset } from '../types/bracket';

export const BRACKET_PRESETS_STORAGE_KEY = 'switchlab-bracket-presets-v1';

export function loadBracketPresets(): BracketCustomPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BRACKET_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is BracketCustomPreset =>
        Boolean(p && typeof p.id === 'string' && typeof p.name === 'string' && p.config && typeof p.config.poolSize === 'number')
    );
  } catch {
    return [];
  }
}

export function saveBracketPresets(presets: BracketCustomPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BRACKET_PRESETS_STORAGE_KEY, JSON.stringify(presets.slice(0, 20)));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function addBracketPreset(
  existing: BracketCustomPreset[],
  preset: Omit<BracketCustomPreset, 'id' | 'createdAt'>
): BracketCustomPreset[] {
  const cleanName = preset.name.trim().slice(0, 48) || `Custom ${preset.config.poolSize}-Switch`;
  const entry: BracketCustomPreset = {
    ...preset,
    name: cleanName,
    id: `bp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...existing.filter((p) => p.name.toLowerCase() !== cleanName.toLowerCase())].slice(0, 20);
  saveBracketPresets(next);
  return next;
}

export function deleteBracketPreset(existing: BracketCustomPreset[], id: string): BracketCustomPreset[] {
  const next = existing.filter((p) => p.id !== id);
  saveBracketPresets(next);
  return next;
}
