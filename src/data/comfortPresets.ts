import type { ComplexityLevel } from '../types/switch';

export const EXPERIENCE_PRESETS: Array<{
  id: ComplexityLevel;
  title: string;
  subtitle: string;
  autoVisualizers: boolean;
  autoModRack: boolean;
  summary: string;
}> = [
  {
    id: 'simple',
    title: 'Simple',
    subtitle: 'Just here to listen and type. Plain-English feel, volume, and friendly verdict bars with zero jargon.',
    autoVisualizers: true,
    autoModRack: false,
    summary: 'Animated stem · plain-English verdicts · zero jargon',
  },
  {
    id: 'standard',
    title: 'Normal',
    subtitle: 'Includes Simple plus 6-category ratings, use-case fit, ~dBA volume, polymer takeaways, phase view & mod presets.',
    autoVisualizers: true,
    autoModRack: true,
    summary: '6-category ratings · smart mod tip · phase oscilloscope',
  },
  {
    id: 'pro',
    title: 'Studio',
    subtitle: 'Includes Normal plus 8-category percentiles, curve diagnosis, prescribed mod builds, radar chart & full hardware sliders.',
    autoVisualizers: true,
    autoModRack: true,
    summary: '8-category percentiles · mod prescriptions · radar & curves',
  },
  {
    id: 'advanced',
    title: 'Advanced',
    subtitle: 'Complete engineering superset: 32-band Log-FFT, work integrals (mJ), linearity R², 8 DSP nodes & raw scraped audit.',
    autoVisualizers: true,
    autoModRack: true,
    summary: '32-band FFT · mJ calculus · R² & raw scraped dossier',
  },
];
