import type { ActiveTab } from '../components/AppHeader';

interface TabSeoEntry {
  path: string;
  title: string;
  description: string;
}

export const TAB_SEO_META: Record<ActiveTab, TabSeoEntry> = {
  home: {
    path: '/',
    title: 'SwitchLab — Mechanical Switch Sound Studio & Repository',
    description:
      'Audition mechanical keyboard switches, test lube, foam, and plate mods in real time, compare force curves, and find your ideal switch with SwitchLab.',
  },
  repository: {
    path: '/repository',
    title: 'Switch Repository & Ratings | SwitchLab',
    description:
      'Browse and audition hundreds of linear, tactile, clicky, and silent mechanical switches with force curves, polymer specs, and 8-axis ratings.',
  },
  compare: {
    path: '/compare',
    title: 'Side-by-Side Switch Compare Lab | SwitchLab',
    description:
      'Compare mechanical keyboard switches side by side with matched recording rigs, overlaid force-displacement curves, and live FFT spectrum charts.',
  },
  playground: {
    path: '/playground',
    title: 'Typing Playground, Beatmaker & Switchle | SwitchLab',
    description:
      'Type on a live mechanical switch deck with custom plate and foam mods, play the daily Switchle audio puzzle, or compose beats with switch voices.',
  },
  quiz: {
    path: '/quiz',
    title: 'Switch Finder Quiz & Trivia Arena | SwitchLab',
    description:
      'Take the 10-step Mechanical Switch Finder Quiz for tailored switch and mod matches, or test your acoustic skills in Switch Trivia and Pure Nerds Lab.',
  },
  wiki: {
    path: '/wiki',
    title: 'Beginner Mechanical Keyboard & Switch Wiki | SwitchLab',
    description:
      'Learn mechanical keyboard anatomy, switch types, sound words like thock and clack, force curves, acoustic mods, and how SwitchLab works.',
  },
  sources: {
    path: '/sources',
    title: 'Public Switch Datasets & Sound Packs | SwitchLab',
    description:
      'Explore public mechanical switch datasets, ThereminGoat force curves, SwitchDB polymer specs, and community sound packs powering SwitchLab.',
  },
};

const VALID_TABS: ActiveTab[] = ['home', 'repository', 'compare', 'playground', 'quiz', 'wiki', 'sources'];

export function parseTabFromLocation(): ActiveTab {
  if (typeof window === 'undefined') return 'home';
  const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (VALID_TABS.includes(cleanPath as ActiveTab)) return cleanPath as ActiveTab;

  const params = new URLSearchParams(window.location.search);
  const qTab = (params.get('tab') || params.get('view') || '').toLowerCase();
  if (VALID_TABS.includes(qTab as ActiveTab)) return qTab as ActiveTab;

  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (VALID_TABS.includes(hash as ActiveTab)) return hash as ActiveTab;

  return 'home';
}

function setMetaAttr(selector: string, attr: 'content' | 'href', value: string): void {
  const el = document.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

function setCanonicalUrl(url: string): void {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function syncSeoForTab(tab: ActiveTab): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const meta = TAB_SEO_META[tab] || TAB_SEO_META.home;
  const origin = window.location.origin;
  const canonicalUrl = `${origin}${meta.path}`;
  const ogImageUrl = `${origin}/og-card.jpg`;

  document.title = meta.title;
  setMetaAttr('meta[name="description"]', 'content', meta.description);
  setCanonicalUrl(canonicalUrl);
  setMetaAttr('meta[property="og:title"]', 'content', meta.title);
  setMetaAttr('meta[property="og:description"]', 'content', meta.description);
  setMetaAttr('meta[property="og:url"]', 'content', canonicalUrl);
  setMetaAttr('meta[property="og:image"]', 'content', ogImageUrl);
  setMetaAttr('meta[name="twitter:title"]', 'content', meta.title);
  setMetaAttr('meta[name="twitter:description"]', 'content', meta.description);
  setMetaAttr('meta[name="twitter:image"]', 'content', ogImageUrl);
}
