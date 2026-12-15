import type { SwitchProfile } from '../types/switch';

const NOISE_PARENS_RE =
  /\((?:linear|tactile|clicky|thick clicky|heavy|medium|budget king|original by [^)]+|full travel|linear\s*[-—]?\s*budget king|linear\s*heavy|linear\s*medium|thick\s*clicky\s*heavy)\)/gi;
const PIN_PARENS_RE = /\((?:3\s*pin|5\s*pin|3-pin|5-pin)\)/gi;
const NOISE_WORDS_RE = /\b(?:3-?pin|5-?pin|keycaps?|full\s*travel|travel|remeasured|alternate)\b/gi;
const KEYCAP_DASH_RE = /\s*[·\-–—]\s*(?:abs|pbt)\b/gi;

const EXACT_ALIAS_MAP: Record<string, string> = {
  'msim-holy-pandas': 'holy panda|tactile',
  'msim-cream-travel': 'novelkeys cream|linear',
  'mv-cream-travel': 'novelkeys cream|linear',
  'mv-eg-oreo': 'everglide oreo|tactile',
  'mv-eg-crystal-purple': 'everglide crystal purple|tactile',
};

export function hasNoiseNaming(name: string): boolean {
  return (
    /\b(?:cherrymx|mxblack|mxblue|mxbrown|mxred|telios)\b/i.test(name) ||
    /\b(?:abs|pbt|keycaps?|full\s*travel|travel|remeasured|alternate)\b/i.test(name) ||
    /\((?:3\s*pin|5\s*pin|original by|linear\s*[-—])/i.test(name) ||
    (!/\b(?:gen|v|rev|r1)\s+[35]$/i.test(name) && /\s[35]$/.test(name)) ||
    /^pandas$/i.test(name.trim())
  );
}

export function buildCanonicalSwitchKey(sw: SwitchProfile): string {
  if (sw.sourceOrigin === 'imported') return `imported|${sw.id}`;
  if (EXACT_ALIAS_MAP[sw.id]) return EXACT_ALIAS_MAP[sw.id];

  let raw = sw.name.toLowerCase().trim();
  if (raw === 'pandas' || raw === 'holy pandas') return 'holy panda|tactile';
  if (sw.sourceOrigin === 'scraped-switchesdb' && !/\b(?:gen|v|rev|r1)\s+[35]$/i.test(raw)) {
    raw = raw.replace(/\s+[35]$/, '');
  }

  const isClickiez = /clickiez/i.test(raw);
  const withoutParens = raw.replace(/\([^)]*\)/g, ' ');
  const bareMode = withoutParens.match(/\b(linear|tactile|clicky|silent)\b/)?.[1];

  let x = raw;
  if (!isClickiez) x = x.replace(NOISE_PARENS_RE, ' ');
  x = x
    .replace(PIN_PARENS_RE, ' ')
    .replace(NOISE_WORDS_RE, ' ')
    .replace(KEYCAP_DASH_RE, ' ')
    .replace(/\b(?:abs|pbt)\b$/gi, ' ')
    .replace(/\bcherrymx\b/g, 'cherry mx')
    .replace(/\bmx(black|blue|brown|red)\b/g, 'mx $1')
    .replace(/^mx\s+(black|blue|brown|red|speed|silent|clear|green|grey|white)\b/, 'cherry mx $1')
    .replace(/^cherry\s+(black|blue|brown|red|clear|green|grey|white|silent|speed|ergo)\b/, 'cherry mx $1')
    .replace(/\bcherry mx black hyperglide\b/g, 'cherry mx hyperglide black')
    .replace(/\bcherry mx brown hyperglide\b/g, 'cherry mx hyperglide brown')
    .replace(/\bcherry mx red hyperglide\b/g, 'cherry mx hyperglide red')
    .replace(/\bkaihua\b/g, 'kailh')
    .replace(/\btelios\b/g, 'tealios')
    .replace(/\bnk\b/g, 'novelkeys')
    .replace(/\bnovelkeys\s+kailh\s+cream\b/g, 'novelkeys cream')
    .replace(/\bnovelkeys\s+kailh\s+box\s+cream\b/g, 'novelkeys box cream')
    .replace(/\bnovelkeys\s+kailh\s+box\s+(jade|navy)\b/g, 'kailh box $1')
    .replace(/\b(?:drop\s*\+?\s*invyr|invyr)\s+holy\s+panda\b/g, 'holy panda')
    .replace(/\bholy\s+pandas\b/g, 'holy panda')
    .replace(/\bjwk\s+alpaca\b/g, 'alpaca')
    .replace(/\balpaca\s+v2\s+linear\b/g, 'alpaca v2');

  if (/^alpaca$/i.test(x.trim())) x = 'alpaca v2';
  x = x
    .replace(/\bzealpc\s+(tealios|zealios)\b/g, '$1')
    .replace(/\btealios\s+v2\s+67g\b/g, 'tealios v2')
    .replace(/\bgateron\s+black\s+ink\b/g, 'gateron ink black v2')
    .replace(/\b(?:steelseries\s+)?apex\s+pro(?:\s+tkl)?\s+v2\b/g, 'steelseries apex pro v2');

  if (!isClickiez) x = x.replace(/\s+(?:linear|tactile|clicky)$/i, '');
  x = x.replace(/['"`]/g, '').replace(/[^a-z0-9.]+/g, ' ').replace(/\.$/, '').replace(/\s+/g, ' ').trim();

  const isChocOrBoxClicky = /\bkailh\s+(?:choc|box)\s+(?:white|jade|navy|pink|pale blue)\b/.test(x);
  const modeTag = isClickiez
    ? (x.match(/\b(linear|tactile|clicky)\b/)?.[1] || sw.type)
    : isChocOrBoxClicky
      ? 'clicky'
      : (bareMode || sw.type);

  return `${x || sw.id}|${modeTag}`;
}

export function tokenizeForSimilarity(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/\bkaihua\b/g, 'kailh')
    .replace(/\bnk\b/g, 'novelkeys')
    .replace(/\bcherrymx\b/g, 'cherry mx')
    .replace(/[^a-z0-9.]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0 && !['switch', 'switches', 'pin', '3', '5', 'abs', 'pbt'].includes(t));
}
