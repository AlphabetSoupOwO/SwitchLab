import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'obsidian' | 'mineral' | 'birch' | 'moss';

export interface ThemeMeta {
  id: ThemeMode;
  label: string;
  polarity: 'dark' | 'light';
  tagline: string;
  canvasHex: string;
  surfaceHex: string;
  accentHex: string;
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: 'obsidian',
    label: 'Obsidian Studio',
    polarity: 'dark',
    tagline: 'Deep charcoal & studio amber',
    canvasHex: '#0B0D10',
    surfaceHex: '#13161B',
    accentHex: '#F59E0B',
  },
  {
    id: 'mineral',
    label: 'Mineral Slate',
    polarity: 'light',
    tagline: 'Low-glare stone & copper',
    canvasHex: '#D4DBE3',
    surfaceHex: '#E2E7EE',
    accentHex: '#B45309',
  },
  {
    id: 'birch',
    label: 'Nordic Birch',
    polarity: 'light',
    tagline: 'Warm linen & terracotta',
    canvasHex: '#E4DFD7',
    surfaceHex: '#EEEAE3',
    accentHex: '#C2410C',
  },
  {
    id: 'moss',
    label: 'Midnight Moss',
    polarity: 'dark',
    tagline: 'Forest slate & warm amber',
    canvasHex: '#0B1110',
    surfaceHex: '#131B19',
    accentHex: '#F59E0B',
  },
];

const THEME_KEY = 'switchlab_theme_v1';

function normalizeTheme(raw: string | null): ThemeMode {
  if (raw === 'light' || raw === 'mineral') return 'mineral';
  if (raw === 'birch') return 'birch';
  if (raw === 'moss') return 'moss';
  return 'obsidian';
}

function readStoredTheme(): ThemeMode {
  try {
    return normalizeTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return 'obsidian';
  }
}

export function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'obsidian' || theme === 'moss';
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  const metaColor = THEME_OPTIONS.find((t) => t.id === theme)?.canvasHex || '#0B0D10';
  if (meta) meta.setAttribute('content', metaColor);
}

export function useThemeMode() {
  const [theme, setTheme] = useState<ThemeMode>(() => readStoredTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const cycleTheme = useCallback(() => {
    setTheme((prev) => {
      const idx = THEME_OPTIONS.findIndex((t) => t.id === prev);
      return THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length].id;
    });
  }, []);

  return { theme, setTheme, toggleTheme: cycleTheme };
}

export function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document === 'undefined' ? true : document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setIsDark(el.classList.contains('dark'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(el, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => obs.disconnect();
  }, []);

  return isDark;
}
