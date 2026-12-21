import { useEffect, useState } from 'react';
import type { ThemeMode } from '../../hooks/useThemeMode';

export interface DemoPalette {
  theme: ThemeMode;
  isDark: boolean;
  accent: string;
  accentBright: string;
  accentDeep: string;
  accentSoft: string;
  accentStroke: string;
  accentInk: string;
  neutralHigh: string;
  neutralMid: string;
  neutralLow: string;
  housingTop: string;
  housingBottom: string;
  housingEdge: string;
  keycapTop: string;
  keycapSide: string;
  stemFill: string;
  stemEdge: string;
  pcbFill: string;
  pcbPad: string;
  caseFill: string;
  plateFill: string;
  metalTint: string;
  textMain: string;
  textMuted: string;
  textSubtle: string;
  danger: string;
  dangerSoft: string;
}

const PALETTES: Record<ThemeMode, DemoPalette> = {
  obsidian: {
    theme: 'obsidian',
    isDark: true,
    accent: '#F59E0B',
    accentBright: '#FDE68A',
    accentDeep: '#B45309',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    accentStroke: 'rgba(245, 158, 11, 0.48)',
    accentInk: '#0B0D10',
    neutralHigh: '#CBD5E1',
    neutralMid: '#64748B',
    neutralLow: '#334155',
    housingTop: '#262B35',
    housingBottom: '#1B1F27',
    housingEdge: 'rgba(255, 255, 255, 0.20)',
    keycapTop: '#2E3440',
    keycapSide: '#1D222B',
    stemFill: '#E5E7EB',
    stemEdge: 'rgba(15, 23, 42, 0.45)',
    pcbFill: '#171C23',
    pcbPad: '#D97706',
    caseFill: '#12151A',
    plateFill: '#333B48',
    metalTint: '#94A3B8',
    textMain: '#F1F3F5',
    textMuted: '#9CA3AF',
    textSubtle: '#788292',
    danger: '#FB7185',
    dangerSoft: 'rgba(251, 113, 133, 0.16)',
  },
  moss: {
    theme: 'moss',
    isDark: true,
    accent: '#F59E0B',
    accentBright: '#FDE68A',
    accentDeep: '#B45309',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    accentStroke: 'rgba(245, 158, 11, 0.48)',
    accentInk: '#0B1110',
    neutralHigh: '#D1DFD9',
    neutralMid: '#6E857D',
    neutralLow: '#2E403A',
    housingTop: '#22312C',
    housingBottom: '#17221F',
    housingEdge: 'rgba(226, 242, 236, 0.22)',
    keycapTop: '#2A3A35',
    keycapSide: '#192420',
    stemFill: '#E4ECE9',
    stemEdge: 'rgba(11, 17, 16, 0.45)',
    pcbFill: '#131D1A',
    pcbPad: '#D97706',
    caseFill: '#0E1614',
    plateFill: '#2C3D38',
    metalTint: '#9BB0A8',
    textMain: '#EEF4F2',
    textMuted: '#93A7A0',
    textSubtle: '#6F847D',
    danger: '#FB7185',
    dangerSoft: 'rgba(251, 113, 133, 0.16)',
  },
  mineral: {
    theme: 'mineral',
    isDark: false,
    accent: '#C2590A',
    accentBright: '#9A4108',
    accentDeep: '#7C3306',
    accentSoft: 'rgba(194, 89, 10, 0.14)',
    accentStroke: 'rgba(180, 83, 9, 0.44)',
    accentInk: '#FAF8F5',
    neutralHigh: '#334155',
    neutralMid: '#64748B',
    neutralLow: '#94A3B8',
    housingTop: '#B8C4D2',
    housingBottom: '#93A3B6',
    housingEdge: 'rgba(15, 23, 42, 0.28)',
    keycapTop: '#334155',
    keycapSide: '#1E293B',
    stemFill: '#F1F5F9',
    stemEdge: 'rgba(15, 23, 42, 0.34)',
    pcbFill: '#243040',
    pcbPad: '#D97706',
    caseFill: '#64748B',
    plateFill: '#8B9BB0',
    metalTint: '#475569',
    textMain: '#0F172A',
    textMuted: '#435267',
    textSubtle: '#54657A',
    danger: '#BE123C',
    dangerSoft: 'rgba(190, 18, 60, 0.12)',
  },
  birch: {
    theme: 'birch',
    isDark: false,
    accent: '#C2410C',
    accentBright: '#9A3412',
    accentDeep: '#7C2D12',
    accentSoft: 'rgba(194, 65, 12, 0.14)',
    accentStroke: 'rgba(194, 65, 12, 0.44)',
    accentInk: '#FAF8F5',
    neutralHigh: '#292524',
    neutralMid: '#575049',
    neutralLow: '#A8A095',
    housingTop: '#C8BFAF',
    housingBottom: '#A69A88',
    housingEdge: 'rgba(28, 25, 23, 0.28)',
    keycapTop: '#3F3833',
    keycapSide: '#292524',
    stemFill: '#F5F2EC',
    stemEdge: 'rgba(28, 25, 23, 0.34)',
    pcbFill: '#312C28',
    pcbPad: '#EA580C',
    caseFill: '#78716C',
    plateFill: '#A3998C',
    metalTint: '#57534E',
    textMain: '#1C1917',
    textMuted: '#575049',
    textSubtle: '#6E655C',
    danger: '#BE123C',
    dangerSoft: 'rgba(190, 18, 60, 0.12)',
  },
};

function readDomTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'obsidian';
  const raw = document.documentElement.dataset.theme;
  if (raw === 'mineral' || raw === 'birch' || raw === 'moss' || raw === 'obsidian') return raw;
  return document.documentElement.classList.contains('dark') ? 'obsidian' : 'mineral';
}

export function useDemoPalette(): DemoPalette {
  const [theme, setTheme] = useState<ThemeMode>(() => readDomTheme());

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setTheme(readDomTheme());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(el, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => obs.disconnect();
  }, []);

  return PALETTES[theme];
}
