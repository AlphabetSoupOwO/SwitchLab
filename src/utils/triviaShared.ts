export type TriviaDifficulty = 'easy' | 'medium' | 'hard' | 'endless';
export type TriviaQuizKind = 'switch-trivia' | 'nerd-lab';

export interface DifficultyConfig {
  id: TriviaDifficulty;
  label: string;
  nerdLabel: string;
  rounds: number | null; // null = endless until miss or pool exhausted
  initialHints: number;
  pointsPerCorrect: number;
  description: string;
  nerdDescription: string;
}

export const TRIVIA_DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Casual',
    nerdLabel: 'Lab Tech',
    rounds: 6,
    initialHints: 3,
    pointsPerCorrect: 100,
    description: '6 rounds · rich clues + playable audio · 3 hints',
    nerdDescription: '6 rounds · core telemetry & 2-switch comparisons · 3 hints',
  },
  {
    id: 'medium',
    label: 'Enthusiast',
    nerdLabel: 'Acoustic Engineer',
    rounds: 8,
    initialHints: 2,
    pointsPerCorrect: 150,
    description: '8 rounds · tighter distractors · 2 hints',
    nerdDescription: '8 rounds · DSP bands, calculus & comparisons · 2 hints',
  },
  {
    id: 'hard',
    label: 'Master',
    nerdLabel: 'Savant',
    rounds: 10,
    initialHints: 1,
    pointsPerCorrect: 225,
    description: '10 rounds · sparse clues & near-twin options · 1 hint',
    nerdDescription: '10 rounds · blind curve overlays & tight deltas · 1 hint',
  },
  {
    id: 'endless',
    label: 'Endless',
    nerdLabel: 'Endless',
    rounds: null,
    initialHints: 2,
    pointsPerCorrect: 140,
    description: 'Escalates every 3 rounds until 1 miss or all switches cleared',
    nerdDescription: 'Progressive Tier 1→4 lab gauntlet until 1 miss or full clear',
  },
];

export interface TriviaRoundResult {
  round: number;
  correct: boolean;
  usedHint: boolean;
  tier: number;
  promptShort: string;
  chosenLabel: string;
  answerLabel: string;
}

export interface TriviaBestRecord {
  bestScore: number;
  bestStreak: number;
  bestRounds: number;
}

export function getEndlessTier(roundIndex: number): 1 | 2 | 3 | 4 {
  if (roundIndex < 3) return 1;
  if (roundIndex < 7) return 2;
  if (roundIndex < 12) return 3;
  return 4;
}

export function getEndlessTierLabel(tier: 1 | 2 | 3 | 4, kind: TriviaQuizKind): string {
  if (kind === 'nerd-lab') {
    return tier === 1 ? 'Tier 1 · Lab Tech' : tier === 2 ? 'Tier 2 · Engineer' : tier === 3 ? 'Tier 3 · Savant' : 'Tier 4 · Grandmaster';
  }
  return tier === 1 ? 'Tier 1 · Casual' : tier === 2 ? 'Tier 2 · Enthusiast' : tier === 3 ? 'Tier 3 · Master' : 'Tier 4 · Grandmaster';
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function loadTriviaBest(kind: TriviaQuizKind, diff: TriviaDifficulty): TriviaBestRecord {
  try {
    const raw = localStorage.getItem(`switchlab_${kind}_best_${diff}_v1`);
    if (raw) return JSON.parse(raw) as TriviaBestRecord;
  } catch { /* ignore */ }
  return { bestScore: 0, bestStreak: 0, bestRounds: 0 };
}

export function saveTriviaBest(kind: TriviaQuizKind, diff: TriviaDifficulty, score: number, streak: number, roundsCleared: number): TriviaBestRecord {
  const prev = loadTriviaBest(kind, diff);
  const next: TriviaBestRecord = {
    bestScore: Math.max(prev.bestScore, score),
    bestStreak: Math.max(prev.bestStreak, streak),
    bestRounds: Math.max(prev.bestRounds, roundsCleared),
  };
  try { localStorage.setItem(`switchlab_${kind}_best_${diff}_v1`, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}

export function buildTriviaShareText(params: {
  kind: TriviaQuizKind;
  diffLabel: string;
  score: number;
  results: TriviaRoundResult[];
  maxStreak: number;
  clearedAllEndless?: boolean;
  format: 'discord' | 'reddit';
}): string {
  const { kind, diffLabel, score, results, maxStreak, clearedAllEndless, format } = params;
  const title = kind === 'nerd-lab' ? 'SwitchLab Pure Nerds Lab' : 'SwitchLab Switch Trivia';
  const correctCount = results.filter((r) => r.correct).length;
  const hintsUsed = results.filter((r) => r.usedHint).length;
  const pct = results.length ? Math.round((correctCount / results.length) * 100) : 0;
  const tiles = results.map((r) => (!r.correct ? '⬛' : r.usedHint ? '🟨' : '🟩'));
  const maxTier = results.reduce((m, r) => Math.max(m, r.tier), 1);

  const rows: string[] = [];
  for (let i = 0; i < tiles.length; i += 8) rows.push(tiles.slice(i, i + 8).join(' '));
  const statusLine = clearedAllEndless ? 'PERFECT FULL-POOL CLEAR!' : `${correctCount}/${results.length} (${pct}%)`;

  if (format === 'reddit') {
    return [
      `**${title} (${diffLabel})** — ${score} pts · ${statusLine} · 🔥 Streak ${maxStreak} · Hints ${hintsUsed}${diffLabel === 'Endless' ? ` · Tier ${maxTier}` : ''}`,
      '',
      rows.join('\n\n'),
      '',
      '🟩 Clean · 🟨 Hint · ⬛ Miss — SwitchLab Quiz',
    ].join('\n');
  }
  return [
    `${title} [${diffLabel}] · ${score} pts · ${statusLine}`,
    `Streak ${maxStreak} · Hints ${hintsUsed}${diffLabel === 'Endless' ? ` · Max Tier ${maxTier}` : ''}`,
    ...rows,
    '🟩 Clean · 🟨 Hint · ⬛ Miss — SwitchLab',
  ].join('\n');
}
