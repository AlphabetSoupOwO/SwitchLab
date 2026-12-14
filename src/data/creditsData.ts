export interface CreditEntry {
  name: string;
  role: string;
  license?: string;
  url?: string;
  note: string;
}

export const PROJECT_CREDITS: CreditEntry[] = [
  {
    name: 'AlphabetSoup',
    role: 'Creator, Concept & Direction',
    note: 'Product vision, acoustic lab workflows, mod tuning direction, and community switch curation.',
  },
  {
    name: 'Gemini (AI Co-Builder)',
    role: 'Engineering & Web Audio DSP',
    note: 'Interactive UI engineering, deterministic Web Audio synthesis engine, force-curve telemetry, and Cloudflare edge optimization.',
  },
];

export const DATA_SOURCE_CREDITS: CreditEntry[] = [
  {
    name: 'ThereminGoat (switch-scores & force-curves)',
    role: 'Switch Reviews & Empirical CSVs',
    license: 'Community Archive',
    url: 'https://github.com/ThereminGoat/force-curves',
    note: 'Measured mechanical switch force-displacement curves and multi-axis review score sheets.',
  },
  {
    name: 'SwitchDB (skwee357)',
    role: 'Polymer & Spec Definitions',
    license: 'GPL-3.0',
    url: 'https://github.com/skwee357/switchdb',
    note: 'Structured TypeScript hardware specs for stem/housing polymers, spring weights, and factory lube.',
  },
  {
    name: 'BluePylons Open-Switch-Curve-Meter',
    role: 'Open Force-Curve Data',
    license: 'CC-BY 4.0',
    url: 'https://github.com/bluepylons/Open-Switch-Curve-Meter',
    note: 'Open-hardware force-curve measurements integrated via SwitchesDB.',
  },
  {
    name: 'SwitchesDB & Input Club / HaaTa',
    role: 'Normalized Curve Archive',
    license: 'Community Archive',
    url: 'https://switchesdb.com',
    note: 'Unified empirical force-displacement archive combining BluePylons, HaaTa, and ThereminGoat curves.',
  },
  {
    name: 'Mechvibes (hainguyents13)',
    role: 'Official Keystroke Sound Packs',
    license: 'MIT',
    url: 'https://github.com/hainguyents13/mechvibes',
    note: 'Keystroke audio packs used for real-time acoustic playback and spectral analysis.',
  },
  {
    name: 'KlinkMac (rockykusuma)',
    role: 'Dual-Stroke WAV Packs',
    license: 'MIT',
    url: 'https://github.com/rockykusuma/klinkmac',
    note: 'Paired press and release mechanical switch recordings.',
  },
  {
    name: 'MechSim (cjlangan)',
    role: 'Community Audio Packs',
    license: 'MIT',
    url: 'https://github.com/cjlangan/MechSim',
    note: 'Community switch sound recordings for extended acoustic comparisons.',
  },
  {
    name: 'MonkeySounds (NSTechBytes)',
    role: 'Keyboard WAV Library',
    license: 'GPL-2.0',
    url: 'https://github.com/NSTechBytes/MonkeySounds',
    note: 'Filtered mechanical keyboard WAV sound packs.',
  },
  {
    name: 'Keyboard Builder (rw3iss)',
    role: 'Switch Variant Catalog',
    license: 'Public Repo',
    url: 'https://github.com/rw3iss/keyboard-builder',
    note: 'Reference hardware entries across MX, BOX, Choc, Optical, and Hall Effect variants.',
  },
  {
    name: 'Wayclick Soundpacks (dusklinux)',
    role: 'Filtered Switch Sound Packs',
    license: 'Public Repo',
    url: 'https://github.com/dusklinux/wayclick_soundpacks',
    note: 'Community mechanical switch audio pack collection.',
  },
];

export const STACK_CREDITS = [
  'React 19 (MIT)',
  'Vite (MIT)',
  'Tailwind CSS (MIT)',
  'Lucide Icons (ISC)',
  'Motion (MIT)',
  'Web Audio API',
  'jsDelivr CDN',
  'Cloudflare Pages',
];
