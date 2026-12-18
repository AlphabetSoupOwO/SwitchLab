import { BookOpen, Compass, Database, GitCompare, Keyboard, Layers } from 'lucide-react';
import type { VisualDemoTopic } from '../FeatureVisualDemos';

export const FEATURED_IDS = ['gateron-oil-king', 'gazzew-boba-u4t', 'kailh-box-jade', 'gazzew-boba-u4-silent'];

export const HOME_NAV_GUIDES = [
  { tab: 'repository' as const, title: 'Repository', desc: 'Windowed scrollable catalog—tap any switch to glide open live mods, ratings, and force curves.', action: 'Open Repository', icon: Layers },
  { tab: 'compare' as const, title: 'Compare Lab', desc: 'Compare 2–6 switches side-by-side from matched recording rigs, or run a Blind Ear Test.', action: 'Open Compare Lab', icon: GitCompare },
  { tab: 'playground' as const, title: 'Typing Playground', desc: 'Type live with your keyboard, play Switchle daily audio puzzles, or drum in Beatmaker.', action: 'Open Playground', icon: Keyboard },
  { tab: 'quiz' as const, title: 'Switch Quiz & Trivia', desc: 'Take the 10-step Switch Finder Quiz or test your acoustic knowledge in Trivia & Pure Nerds Lab.', action: 'Start Quiz', icon: Compass },
  { tab: 'wiki' as const, title: 'Beginner Wiki', desc: 'Plain-English handbook covering switch types, sound terms, specs, acoustic mods, and SwitchLab tools.', action: 'Open Wiki', icon: BookOpen },
  { tab: 'sources' as const, title: 'Public Sources & Guides', desc: 'Sync community force curves and open WAV sound packs, or launch the 9 animated Visual Demos.', action: 'Manage Sources', icon: Database },
  { tab: 'guide' as const, title: 'Animated Visual Demos', desc: 'Interactive slow-motion guides for PE foam, Krytox lube, plates, films, and force curves.', action: 'Watch Demos', icon: BookOpen },
];
