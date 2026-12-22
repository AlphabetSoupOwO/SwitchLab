import type { KeyRole } from '../audio/acousticEngine';
import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { shuffleArray } from './triviaShared';

export interface TriviaAudioClip {
  id: string;
  label: string;
  sw: SwitchProfile;
  mods: ModRackState;
  keyRole?: KeyRole;
}

export interface SwitchTriviaClue {
  label: string;
  value: string;
}

export interface SwitchTriviaQuestion {
  id: string;
  archetype: string;
  prompt: string;
  audioClips: TriviaAudioClip[];
  clues: SwitchTriviaClue[];
  hintText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  tier: 1 | 2 | 3 | 4;
}

const CLIP_LABELS = ['Clip A', 'Clip B', 'Clip C', 'Clip D'];

export function buildAudioEarQuestion(
  pool: SwitchProfile[],
  target: SwitchProfile,
  tier: 1 | 2 | 3 | 4,
  roundIndex: number
): SwitchTriviaQuestion | null {
  const mode = (roundIndex + Math.floor(Math.random() * 3)) % 3;

  // 1. Binary or Multi-Clip: Lubed vs Dry/Unlubed
  if (mode === 0) {
    const isBinary = tier <= 2;
    const lubedMods: ModRackState = { ...DEFAULT_MOD_RACK, bypassed: false, lube205g0: tier >= 3 ? 65 : 95, lubeCompound: 'krytox-205g0', springOil: 'krytox-105' };
    const dryMods: ModRackState = { ...DEFAULT_MOD_RACK, bypassed: false, lube205g0: tier >= 3 ? 15 : 0, springOil: 'none' };

    if (isBinary) {
      const answerIsLubed = Math.random() > 0.5;
      const chosenMods = answerIsLubed ? lubedMods : dryMods;
      return {
        id: `st-ear-lube-${roundIndex}-${target.id}`,
        archetype: 'Ear Test · Lube Inspection',
        prompt: 'Listen carefully to the stroke scratch, spring ping, and bottom-out sheen. Is this switch hand-lubed or dry/unlubed?',
        audioClips: [{ id: 'clip-a', label: 'Mystery Sample', sw: target, mods: chosenMods, keyRole: 'alpha' }],
        clues: [
          { label: 'Switch Reference', value: target.name },
          { label: 'Listening Cue', value: 'Listen for high-band rail scratch & spring ping tail' },
        ],
        hintText: `Dry strokes preserve ~3.4kHz rail scratch (${Math.round(target.acousticSignature.scratchFactor * 100)}% base) and metallic spring ring; Krytox 205g0 damps both.`,
        options: ['Hand-Lubed (Krytox 205g0)', 'Dry / Unlubed'],
        correctAnswer: answerIsLubed ? 'Hand-Lubed (Krytox 205g0)' : 'Dry / Unlubed',
        explanation: answerIsLubed
          ? `${target.name} was coated with Krytox 205g0 + 105 spring oil, smoothing rail scratch and muting ping.`
          : `${target.name} was played dry/stock with full rail friction and spring ring audible.`,
        tier,
      };
    }

    // Harder Tier 3/4: Pick the ONE lubed (or dry) clip out of 3–4 near-similar variations
    const clipCount = tier === 4 ? 4 : 3;
    const lubedIdx = Math.floor(Math.random() * clipCount);
    const clips: TriviaAudioClip[] = Array.from({ length: clipCount }, (_, i) => ({
      id: `clip-${i}`,
      label: CLIP_LABELS[i],
      sw: target,
      mods: i === lubedIdx ? lubedMods : dryMods,
      keyRole: 'alpha',
    }));
    return {
      id: `st-ear-lube-multi-${roundIndex}-${target.id}`,
      archetype: `Ear Test · ${clipCount}-Way Lube Blind`,
      prompt: `All ${clipCount} clips use ${target.name}. Only ONE clip is hand-lubed with Krytox 205g0 + spring oil — which one?`,
      audioClips: clips,
      clues: [
        { label: 'Switch', value: target.name },
        { label: 'Challenge', value: `${clipCount} close clips · subtle 65% lube coat` },
      ],
      hintText: 'Focus on the decay tail right after bottom-out and the muted top-out return on the lubed clip.',
      options: clips.map((c) => c.label),
      correctAnswer: clips[lubedIdx].label,
      explanation: `${clips[lubedIdx].label} was hand-lubed (65% 205g0 + 105 oil), reducing high-band scratch and ping vs the dry clips.`,
      tier,
    };
  }

  // 2. Binary / Multi-Clip: Rattly Stabilizer vs Tuned Stabilizer
  if (mode === 1) {
    const rattleMods: ModRackState = { ...DEFAULT_MOD_RACK, bypassed: false, stabTuning: 'rattle', stabModDetail: 'stock-wire' };
    const factoryMods: ModRackState = { ...DEFAULT_MOD_RACK, bypassed: false, stabTuning: 'factory', stabModDetail: 'stock-wire' };
    const tunedMods: ModRackState = { ...DEFAULT_MOD_RACK, bypassed: false, stabTuning: 'tuned', stabModDetail: 'xht-bdz-205g0', lube205g0: 60 };

    if (tier <= 2) {
      const isRattly = Math.random() > 0.5;
      return {
        id: `st-ear-rattle-${roundIndex}-${target.id}`,
        archetype: 'Ear Test · Stabilizer Rattle',
        prompt: 'Audition this 6.25u Spacebar burst. Does this stabilizer have wire rattle or is it cleanly tuned?',
        audioClips: [{ id: 'space-a', label: '6.25u Spacebar', sw: target, mods: isRattly ? rattleMods : tunedMods, keyRole: 'space' }],
        clues: [
          { label: 'Key Under Test', value: '6.25u Spacebar (Stabilized)' },
          { label: 'Listening Cue', value: 'Listen for 3.8–5kHz metallic wire tick on upstroke/hit' },
        ],
        hintText: 'Rattly stabs emit a sharp metallic high-frequency wire chatter right after key impact and on return.',
        options: ['Rattly Wire', 'Cleanly Tuned'],
        correctAnswer: isRattly ? 'Rattly Wire' : 'Cleanly Tuned',
        explanation: isRattly
          ? 'Dry stock wire rattle produced high-frequency metallic chatter on the 6.25u spacebar stroke.'
          : 'XHT-BDZ + Krytox 205g0 housing tuning eliminated wire tick, leaving only a clean spacebar thud.',
        tier,
      };
    }

    const clipCount = tier === 4 ? 4 : 3;
    const cleanIdx = Math.floor(Math.random() * clipCount);
    const clips: TriviaAudioClip[] = Array.from({ length: clipCount }, (_, i) => ({
      id: `clip-${i}`,
      label: CLIP_LABELS[i],
      sw: target,
      mods: i === cleanIdx ? tunedMods : i % 2 === 0 ? factoryMods : rattleMods,
      keyRole: 'space',
    }));
    return {
      id: `st-ear-rattle-multi-${roundIndex}-${target.id}`,
      archetype: `Ear Test · ${clipCount}-Way Stab Check`,
      prompt: `Compare these ${clipCount} Spacebar recordings on ${target.name}. Which ONE clip has zero wire rattle (XHT-BDZ tuned)?`,
      audioClips: clips,
      clues: [
        { label: 'Board Test', value: `${clipCount} Spacebar takes (${target.name})` },
        { label: 'Trap', value: 'Includes subtle factory tick vs full rattle' },
      ],
      hintText: 'Factory stabs still leave a faint 2.8kHz tick; only the XHT-BDZ tuned clip stays pure low-end.',
      options: clips.map((c) => c.label),
      correctAnswer: clips[cleanIdx].label,
      explanation: `${clips[cleanIdx].label} uses XHT-BDZ tuned stabilizers; the others exhibit factory or stock wire chatter.`,
      tier,
    };
  }

  // 3. Thockier vs Clackier Ear Comparison (2 switches on Tier 1-2, 3 on Tier 3, 4 switches on Tier 4!)
  const clipCount = tier === 1 ? 2 : tier === 2 ? 2 : tier === 3 ? 3 : 4;
  const askThockiest = Math.random() > 0.5;
  const nonSilent = pool.filter((s) => s.type !== 'silent');
  const sorted = [...nonSilent].sort((a, b) =>
    askThockiest
      ? (b.acousticSignature.thockBias * 200 - b.acousticSignature.fundamentalHz) - (a.acousticSignature.thockBias * 200 - a.acousticSignature.fundamentalHz)
      : (b.acousticSignature.bottomOutHz + b.acousticSignature.clickPresence * 1400) - (a.acousticSignature.bottomOutHz + a.acousticSignature.clickPresence * 1400)
  );
  if (sorted.length < clipCount + 2) return null;

  // On easy tier, pick wide acoustic contrast; on harder tiers, pick a tighter cluster with clear separation.
  let selected: SwitchProfile[];
  if (tier <= 2) {
    const topPick = sorted[Math.floor(Math.random() * Math.min(4, sorted.length))];
    const bottomPool = sorted.slice(Math.floor(sorted.length * 0.55));
    const others = shuffleArray(bottomPool.filter((s) => s.id !== topPick.id)).slice(0, clipCount - 1);
    selected = [topPick, ...others];
  } else {
    const metric = (s: SwitchProfile) =>
      askThockiest
        ? s.acousticSignature.thockBias * 200 - s.acousticSignature.fundamentalHz
        : s.acousticSignature.bottomOutHz + s.acousticSignature.clickPresence * 1400;
    const stride = Math.max(1, Math.floor(sorted.length / Math.max(clipCount * 3, 12)));
    const startIdx = Math.floor(Math.random() * Math.max(1, sorted.length - clipCount * stride - 1));
    selected = [sorted[startIdx]];
    for (let i = startIdx + 1; i < sorted.length && selected.length < clipCount; i++) {
      const prev = selected[selected.length - 1];
      if (Math.abs(metric(prev) - metric(sorted[i])) >= (askThockiest ? 18 : 110)) {
        selected.push(sorted[i]);
      }
    }
    if (selected.length < clipCount) {
      for (const s of sorted) {
        if (selected.length >= clipCount) break;
        if (!selected.some((p) => p.id === s.id)) selected.push(s);
      }
    }
  }
  const winner = selected[0];
  const shuffled = shuffleArray(selected);
  const winnerIdx = shuffled.findIndex((s) => s.id === winner.id);
  const clips: TriviaAudioClip[] = shuffled.map((sw, i) => ({
    id: `clip-${i}`,
    label: CLIP_LABELS[i],
    sw,
    mods: DEFAULT_MOD_RACK,
    keyRole: 'alpha',
  }));

  return {
    id: `st-ear-tone-${roundIndex}-${winner.id}`,
    archetype: `Ear Showdown · ${clipCount}-Switch ${askThockiest ? 'Thock' : 'Clack'}`,
    prompt: askThockiest
      ? `Audition all ${clipCount} switches below. Which clip is legitimately the THOCKIEST (deepest fundamental body)?`
      : `Audition all ${clipCount} switches below. Which clip is legitimately the CLACKIEST (brightest upper-mid snap)?`,
    audioClips: clips,
    clues: [
      { label: 'Contenders', value: `${clipCount} switches (${tier >= 3 ? 'tight frequency margin' : 'distinct contrast'})` },
      { label: 'Target Trait', value: askThockiest ? 'Lowest sub-bass fundamental + warm body' : 'Highest bottom-out / presence snap' },
    ],
    hintText: askThockiest
      ? `The thockiest contender bottoms out around ${winner.acousticSignature.fundamentalHz}Hz fundamental (${Math.round(winner.acousticSignature.thockBias * 100)}% thock bias).`
      : `The clackiest contender peaks near ${winner.acousticSignature.bottomOutHz}Hz bottom-out resonance.`,
    options: clips.map((c) => c.label),
    correctAnswer: clips[winnerIdx].label,
    explanation: `${clips[winnerIdx].label} (${winner.name}) wins: ${winner.acousticSignature.fundamentalHz}Hz fundamental, ${winner.acousticSignature.bottomOutHz}Hz bottom-out (${winner.soundProfile}).`,
    tier,
  };
}
