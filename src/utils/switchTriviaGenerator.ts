import { GENERAL_SWITCH_TRIVIA } from '../data/generalSwitchTrivia';
import { MODDING_TRADEOFF_TRIVIA } from '../data/moddingTriviaBank';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { SwitchProfile } from '../types/switch';
import { buildAudioEarQuestion, type SwitchTriviaClue, type SwitchTriviaQuestion } from './switchTriviaAudio';
import { formatMountPinsLabel } from './switchVariants';
import { getEndlessTier, shuffleArray, type TriviaDifficulty } from './triviaShared';

export type { SwitchTriviaClue, SwitchTriviaQuestion };

const COMBINED_TRIVIA_BANK = [...MODDING_TRADEOFF_TRIVIA, ...GENERAL_SWITCH_TRIVIA];

function pickPool(switches: SwitchProfile[]): SwitchProfile[] {
  const curated = switches.filter((s) => s.sourceOrigin === 'curated');
  return curated.length >= 16 ? curated : switches.slice(0, Math.min(80, switches.length));
}

function uniqueValues(items: string[], target: string, count = 4): string[] {
  const set = new Set<string>([target]);
  for (const item of shuffleArray(items)) {
    if (item && !set.has(item)) set.add(item);
    if (set.size >= count) break;
  }
  return shuffleArray(Array.from(set));
}

function pickFactQuestion(
  unusedFacts: typeof COMBINED_TRIVIA_BANK,
  tier: 1 | 2 | 3 | 4,
  demoSw: SwitchProfile
): SwitchTriviaQuestion | null {
  const tierMatched = unusedFacts.filter((f) => f.tier <= tier + 1);
  const moddingFirst = tierMatched.filter((f) => f.category.startsWith('Modding') || f.category === 'Blind-Test Trap');
  const pool =
    moddingFirst.length > 0 && Math.random() < 0.78
      ? moddingFirst
      : tierMatched.length > 0
        ? tierMatched
        : unusedFacts;
  if (pool.length === 0) return null;
  const fact = pool[Math.floor(Math.random() * pool.length)];
  return {
    id: fact.id,
    archetype: fact.category,
    prompt: fact.prompt,
    audioClips: [{ id: 'ref', label: 'Reference Sample', sw: demoSw, mods: DEFAULT_MOD_RACK, keyRole: 'alpha' }],
    clues: fact.clues,
    hintText: fact.hintText,
    options: shuffleArray(fact.options),
    correctAnswer: fact.correctAnswer,
    explanation: fact.explanation,
    tier,
  };
}

export function generateSwitchTriviaQuestion(
  switches: SwitchProfile[],
  difficulty: TriviaDifficulty,
  roundIndex: number,
  usedIds: Set<string>
): SwitchTriviaQuestion | null {
  const pool = pickPool(switches);
  const unused = pool.filter((s) => !usedIds.has(s.id));
  if (unused.length === 0) return null;

  const tier: 1 | 2 | 3 | 4 =
    difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : difficulty === 'hard' ? 3 : getEndlessTier(roundIndex);

  const unusedFacts = COMBINED_TRIVIA_BANK.filter((f) => !usedIds.has(f.id));
  const roll = Math.random();

  // Prioritize practical modding trade-offs & blind-test traps (42%) + live ear tests (36%) + spec deduction (22%).
  if (unusedFacts.length > 0 && (roll < 0.42 || (roundIndex === 0 && roll < 0.6))) {
    const q = pickFactQuestion(unusedFacts, tier, unused[0]);
    if (q) return q;
  }

  if (roll < 0.78) {
    const earTarget = unused[Math.floor(Math.random() * unused.length)];
    const earQ = buildAudioEarQuestion(pool, earTarget, tier, roundIndex);
    if (earQ) return earQ;
  }

  const target = unused[Math.floor(Math.random() * unused.length)];
  const rawMods = { ...DEFAULT_MOD_RACK, bypassed: true };
  const archetypes = ['deduce-switch', 'deduce-type', 'deduce-material', 'deduce-brand'];
  const pickType = archetypes[(roundIndex + Math.floor(Math.random() * archetypes.length)) % archetypes.length];

  if (pickType === 'deduce-type') {
    const clues: SwitchTriviaClue[] = [
      { label: 'Actuation / Bottom', value: `${target.actuationForce}gf / ${target.bottomOutForce}gf` },
      { label: 'Pre / Total Travel', value: `${target.preTravel}mm / ${target.totalTravel}mm` },
      { label: 'Decay Time', value: `${target.acousticSignature.decayMs} ms` },
      ...(tier <= 2 ? [{ label: 'Sound Profile', value: target.soundProfile }] : []),
    ];
    return {
      id: `st-type-${roundIndex}-${target.id}`,
      archetype: 'Mechanism Deduction',
      prompt: 'Listen to the stroke and inspect the travel/acoustic clues. What switch mechanism type is this?',
      audioClips: [{ id: target.id, label: 'Mystery Sample', sw: target, mods: rawMods }],
      clues,
      hintText: target.type === 'clicky' ? `Sharp click transient at ${target.acousticSignature.clickHz}Hz.` : `Decay time is ${target.acousticSignature.decayMs}ms.`,
      options: ['linear', 'tactile', 'clicky', 'silent'],
      correctAnswer: target.type,
      explanation: `${target.name} is a ${target.type} switch (${target.actuationForce}gf actuation, ${target.preTravel}mm pre-travel).`,
      tier,
    };
  }

  if (pickType === 'deduce-material') {
    const clues: SwitchTriviaClue[] = [
      { label: 'Switch', value: target.name },
      { label: 'Type & Sound', value: `${target.type} · ${target.soundProfile}` },
      { label: 'Top / Bottom Housing', value: `${target.topHousing} / ${target.bottomHousing}` },
      ...(tier <= 2 ? [{ label: 'f₀ Fundamental', value: `${target.acousticSignature.fundamentalHz} Hz` }] : []),
    ];
    return {
      id: `st-mat-${roundIndex}-${target.id}`,
      archetype: 'Stem Material Deduction',
      prompt: `Given ${target.name}'s housing pairing and acoustic profile, what is its stem material?`,
      audioClips: [{ id: target.id, label: 'Switch Audio', sw: target, mods: rawMods }],
      clues,
      hintText: `Scratch factor is ${Math.round(target.acousticSignature.scratchFactor * 100)}% with ${formatMountPinsLabel(target)} mount.`,
      options: uniqueValues(pool.map((s) => s.stemMaterial), target.stemMaterial, 4),
      correctAnswer: target.stemMaterial,
      explanation: `${target.name} pairs a ${target.stemMaterial} stem with ${target.topHousing}/${target.bottomHousing} housings.`,
      tier,
    };
  }

  if (pickType === 'deduce-brand') {
    const clues: SwitchTriviaClue[] = [
      { label: 'Switch Type', value: `${target.type} (${target.soundProfile})` },
      { label: 'Stem / Bottom', value: `${target.stemMaterial} / ${target.bottomHousing}` },
      { label: 'Spring & Force', value: `${target.springSpec} · ${target.bottomOutForce}gf` },
      ...(tier <= 2 ? [{ label: 'Travel', value: `${target.preTravel}mm / ${target.totalTravel}mm` }] : []),
    ];
    return {
      id: `st-brand-${roundIndex}-${target.id}`,
      archetype: 'Manufacturer Deduction',
      prompt: 'Which switch manufacturer produces a switch with this exact build recipe?',
      audioClips: [{ id: target.id, label: 'Switch Audio', sw: target, mods: rawMods }],
      clues,
      hintText: `Switch name starts with "${target.name.slice(0, 3)}..." and f₀ fundamental is ${target.acousticSignature.fundamentalHz}Hz.`,
      options: uniqueValues(pool.map((s) => s.brand), target.brand, 4),
      correctAnswer: target.brand,
      explanation: `This spec profile belongs to ${target.name}, manufactured by ${target.brand}.`,
      tier,
    };
  }

  const sameType = pool.filter((s) => s.id !== target.id).sort((a, b) => (a.type === target.type ? -1 : 1) - (b.type === target.type ? -1 : 1));
  const distractors = (tier >= 3 ? sameType : shuffleArray(sameType)).slice(0, 12).map((s) => s.name);
  return {
    id: `st-id-${roundIndex}-${target.id}`,
    archetype: 'Switch Identity Deduction',
    prompt: 'Use the acoustic sample and hardware spec sheet to identify this switch:',
    audioClips: [{ id: target.id, label: 'Mystery Sample', sw: target, mods: { bypassed: true, peFoam: 0, lube205g0: 0, tapeMod: 0, switchFilm: false, caseFoam: 25, plateMaterial: 'aluminum', keycapProfile: 'pbt-cherry', mountStyle: 'top', springSwapWeight: null, stabTuning: 'factory' } }],
    clues: [
      { label: 'Type & Sound', value: `${target.type} · ${target.soundProfile}` },
      { label: 'Materials', value: `${target.stemMaterial} stem · ${target.topHousing}/${target.bottomHousing}` },
      { label: 'Force & Travel', value: `${target.actuationForce}/${target.bottomOutForce}gf · ${target.preTravel}/${target.totalTravel}mm` },
      ...(tier <= 2 ? [{ label: 'Brand', value: target.brand }] : []),
    ],
    hintText: `Made by ${target.brand} (${formatMountPinsLabel(target)}) with ${target.springSpec} spring and ${target.acousticSignature.fundamentalHz}Hz f₀.`,
    options: uniqueValues(distractors, target.name, 4),
    correctAnswer: target.name,
    explanation: `Correct switch: ${target.name} (${target.brand} · ${target.type} · ${target.bottomOutForce}gf).`,
    tier,
  };
}
