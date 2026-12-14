import type { SwitchProfile } from '../types/switch';
import { getLocalDateKey } from './surpriseRecipes';

export type CellMatch = 'exact' | 'close' | 'miss';
export type CellDir = 'match' | 'higher' | 'lower' | 'none';

export interface GuessCellEval {
  label: string;
  value: string;
  match: CellMatch;
  dir: CellDir;
}

export interface SwitchleGuess {
  switchId: string;
  switchName: string;
  cells: GuessCellEval[];
  isCorrect: boolean;
}

export interface SwitchleDailySave {
  dateKey: string;
  targetId: string;
  guesses: string[];
  revealedHints: number;
  status: 'playing' | 'won' | 'lost';
}

export interface SwitchleStats {
  currentStreak: number;
  maxStreak: number;
  lastWonDate: string | null;
  played: number;
  won: number;
}

const DAILY_KEY = 'switchlab_switchle_daily_v1';
const STATS_KEY = 'switchlab_switchle_stats_v1';
const EPOCH_MS = Date.UTC(2026, 0, 1);

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getSwitchlePuzzleNumber(dateKey = getLocalDateKey()): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = Date.UTC(y, (m || 1) - 1, d || 1);
  return Math.max(1, Math.floor((utc - EPOCH_MS) / 86400000) + 1);
}

export function getSwitchlePool(switches: SwitchProfile[]): SwitchProfile[] {
  const curated = switches.filter((s) => s.sourceOrigin === 'curated');
  if (curated.length >= 12) return curated;
  return switches.slice(0, Math.min(40, switches.length));
}

export function getDailySwitchleTarget(switches: SwitchProfile[], dateKey = getLocalDateKey()): SwitchProfile {
  const pool = getSwitchlePool(switches);
  const idx = hashString(`switchle:${dateKey}`) % Math.max(1, pool.length);
  return pool[idx] || switches[0];
}

export function maskSwitchName(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => (word.length <= 2 ? `${word[0] || ''}•` : `${word[0]}${'•'.repeat(Math.min(5, word.length - 1))}`))
    .join(' ');
}

export function evaluateSwitchleGuess(guess: SwitchProfile, target: SwitchProfile): SwitchleGuess {
  const wtDiff = target.bottomOutForce - guess.bottomOutForce;
  const hzDiff = target.acousticSignature.fundamentalHz - guess.acousticSignature.fundamentalHz;
  const matOverlap =
    (guess.stemMaterial.toLowerCase() === target.stemMaterial.toLowerCase() ? 1 : 0) +
    (guess.bottomHousing.toLowerCase() === target.bottomHousing.toLowerCase() ? 1 : 0) +
    (guess.topHousing.toLowerCase() === target.topHousing.toLowerCase() ? 1 : 0);

  const cells: GuessCellEval[] = [
    { label: 'Type', value: guess.type, match: guess.type === target.type ? 'exact' : 'miss', dir: 'none' },
    { label: 'Sound', value: guess.soundProfile, match: guess.soundProfile === target.soundProfile ? 'exact' : 'miss', dir: 'none' },
    {
      label: 'Weight',
      value: `${guess.bottomOutForce}g`,
      match: Math.abs(wtDiff) <= 3 ? 'exact' : Math.abs(wtDiff) <= 9 ? 'close' : 'miss',
      dir: Math.abs(wtDiff) <= 3 ? 'match' : wtDiff > 0 ? 'higher' : 'lower',
    },
    {
      label: 'Pitch',
      value: `${guess.acousticSignature.fundamentalHz}Hz`,
      match: Math.abs(hzDiff) <= 15 ? 'exact' : Math.abs(hzDiff) <= 45 ? 'close' : 'miss',
      dir: Math.abs(hzDiff) <= 15 ? 'match' : hzDiff > 0 ? 'higher' : 'lower',
    },
    {
      label: 'Materials',
      value: guess.stemMaterial,
      match: matOverlap >= 2 ? 'exact' : matOverlap === 1 ? 'close' : 'miss',
      dir: 'none',
    },
  ];

  return { switchId: guess.id, switchName: guess.name, cells, isCorrect: guess.id === target.id };
}

export function loadSwitchleStats(): SwitchleStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw) as SwitchleStats;
  } catch { /* ignore */ }
  return { currentStreak: 0, maxStreak: 0, lastWonDate: null, played: 0, won: 0 };
}

export function recordSwitchleOutcome(won: boolean, dateKey: string): SwitchleStats {
  const prev = loadSwitchleStats();
  const nextPlayed = prev.played + 1;
  const nextWon = prev.won + (won ? 1 : 0);
  let nextStreak = won ? prev.currentStreak + 1 : 0;
  if (won && prev.lastWonDate === dateKey) nextStreak = prev.currentStreak;
  const next: SwitchleStats = {
    played: nextPlayed,
    won: nextWon,
    currentStreak: nextStreak,
    maxStreak: Math.max(prev.maxStreak, nextStreak),
    lastWonDate: won ? dateKey : prev.lastWonDate,
  };
  try { localStorage.setItem(STATS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function loadDailySwitchle(dateKey: string): SwitchleDailySave | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SwitchleDailySave;
    return parsed.dateKey === dateKey ? parsed : null;
  } catch { return null; }
}

export function saveDailySwitchle(save: SwitchleDailySave) {
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

export function buildSwitchleShareText(
  puzzleNum: number,
  guesses: SwitchleGuess[],
  won: boolean,
  hintsUsed: number,
  streak: number,
  format: 'discord' | 'reddit'
): string {
  const score = won ? `${guesses.length}/6` : 'X/6';
  const rows = guesses.map((g) =>
    g.cells
      .map((c) => {
        const box = c.match === 'exact' ? '🟩' : c.match === 'close' ? '🟨' : '⬛';
        const arrow = c.dir === 'higher' ? '⬆️' : c.dir === 'lower' ? '⬇️' : '';
        return `${box}${arrow}`;
      })
      .join(' ')
  );
  if (format === 'reddit') {
    return [
      `**Switchle #${puzzleNum}** — ${score} · ${hintsUsed} Hint${hintsUsed === 1 ? '' : 's'} · 🔥 Streak ${streak}`,
      '',
      'Type | Sound | Wt | Pitch | Mat',
      '---|---|---|---|---',
      ...guesses.map((g) => g.cells.map((c) => (c.match === 'exact' ? '🟩' : c.match === 'close' ? '🟨' : '⬛') + (c.dir === 'higher' ? '↑' : c.dir === 'lower' ? '↓' : '')).join(' | ')),
      '',
      'Audio-first daily challenge on SwitchLab',
    ].join('\n');
  }
  return [
    `Switchle #${puzzleNum} · ${score} · ${hintsUsed} Hint${hintsUsed === 1 ? '' : 's'} · Streak ${streak}`,
    'Type · Sound · Wt · Pitch · Mat',
    ...rows,
    'Audio-first daily challenge on SwitchLab',
  ].join('\n');
}
