import { BookOpen, Compass, Database, GitCompare, Keyboard, Layers } from 'lucide-react';
import type { SwitchType } from '../../types/switch';
import type { VisualDemoTopic } from '../FeatureVisualDemos';

export const FEATURED_IDS = ['gateron-oil-king', 'gazzew-boba-u4t', 'kailh-box-jade', 'gazzew-boba-u4-silent'];

export const SWITCH_TYPE_GUIDE: Array<{
  type: SwitchType;
  title: string;
  switchId: string;
  feel: string;
  summary: string;
  curvePath: string;
}> = [
  {
    type: 'linear',
    title: 'Linear Switches',
    switchId: 'gateron-oil-king',
    feel: 'Smooth straight press · Zero bump',
    summary: 'Consistent travel from top to bottom with a clean single bottom-out sound—popular for gaming and deep thocky builds.',
    curvePath: 'M6 26 L74 6',
  },
  {
    type: 'tactile',
    title: 'Tactile Switches',
    switchId: 'gazzew-boba-u4t',
    feel: 'Physical bump mid-press',
    summary: 'Gives clear finger feedback right as each key registers without adding an artificial click sound.',
    curvePath: 'M6 26 Q28 4 40 16 L74 6',
  },
  {
    type: 'clicky',
    title: 'Clicky Switches',
    switchId: 'kailh-box-jade',
    feel: 'Crisp snap + audible click bar',
    summary: 'Uses an internal click bar to deliver a sharp mechanical snap on both the press and return.',
    curvePath: 'M6 26 L34 5 L42 20 L74 6',
  },
  {
    type: 'silent',
    title: 'Silent Switches',
    switchId: 'gazzew-boba-u4-silent',
    feel: 'Silicone-cushioned quiet stop',
    summary: 'Built-in silicone dampeners soften both downstroke and upstroke impact for shared offices and calls.',
    curvePath: 'M6 26 Q32 13 74 9',
  },
];

export const MOD_DEMO_TOPICS: Array<{
  presetIndex: number;
  label: string;
  shortTag: string;
  visualTopic: VisualDemoTopic;
  whatItDoes: string;
}> = [
  {
    presetIndex: 0,
    label: 'Raw Stock Baseline',
    shortTag: 'Unfiltered switch',
    visualTopic: 'phases',
    whatItDoes: 'No foam or aftermarket lube—lets you hear the bare switch housing, stem material, and spring character exactly as it comes out of the box.',
  },
  {
    presetIndex: 1,
    label: 'PE Foam + 2L Tape',
    shortTag: 'Marbly raindrop pop',
    visualTopic: 'pe-foam',
    whatItDoes: 'Places a thin 0.5mm PE foam sheet between the switch and PCB with two layers of tape underneath, creating that signature bouncy 2.3 kHz raindrop pop.',
  },
  {
    presetIndex: 2,
    label: 'Deep Thock Rig',
    shortTag: 'Warm low-end body',
    visualTopic: 'tape-case',
    whatItDoes: 'Combines Krytox 205g0 lube, a soft POM plate, tall SA keycaps, and full case foam to strip away harsh rattle and deepen the tone.',
  },
  {
    presetIndex: 3,
    label: 'No-Foam Brass Clack',
    shortTag: 'Crisp bright snap',
    visualTopic: 'lube',
    whatItDoes: 'Leaves out dampening foam on a rigid brass plate with filmed housings so every keystroke projects sharp, articulate upper harmonics.',
  },
];

export const HOME_NAV_GUIDES = [
  { tab: 'repository' as const, title: 'Repository', desc: 'Search, filter, and sort switches with hardware visuals, force curves, and similar-sound alternatives.', action: 'Open Repository', icon: Layers, accent: 'text-amber-accent' },
  { tab: 'compare' as const, title: 'Compare Lab', desc: 'Compare any two switches side-by-side from the same recording rig, or run a Blind Ear Test without seeing names.', action: 'Open Compare Lab', icon: GitCompare, accent: 'text-cyan-accent' },
  { tab: 'playground' as const, title: 'Typing Playground', desc: 'Type on your own keyboard or play the hands-free Auto-Type Demo while tweaking PE foam and lube live.', action: 'Open Playground', icon: Keyboard, accent: 'text-ink' },
  { tab: 'quiz' as const, title: 'Switch Quiz', desc: 'Hear choices at every step, pick your switch match, and audition mods to get your optimal build recipe.', action: 'Start Quiz', icon: Compass, accent: 'text-cyan-accent' },
  { tab: 'sources' as const, title: 'Public Sources', desc: 'Sync live specs, ThereminGoat force curves, and Mechvibes sound packs straight from public GitHub repos.', action: 'Manage Sources', icon: Database, accent: 'text-muted' },
  { tab: 'guide' as const, title: 'Visual Feature Guides', desc: 'Interactive animations explaining PE foam, Krytox 205g0 lube, force curves, and acoustic keystroke phases.', action: 'Browse Guides', icon: BookOpen, accent: 'text-amber-accent' },
];
