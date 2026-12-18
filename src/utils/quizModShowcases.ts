import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from '../data/switches';
import type { ModRackState, ModShowcaseOption, QuizAnswers, SwitchProfile } from '../types/switch';

export function getSuggestedModPair(sw: SwitchProfile, answers: QuizAnswers): { name?: string; mods?: Partial<ModRackState> } {
  if (answers.modPreference === 'stock') return { name: 'Stock Reference', mods: BUILT_IN_MOD_PRESETS[0].mods };
  if (answers.modPreference === 'light-tune') {
    const plate = answers.boardContext === 'flex-gasket' ? 'polycarbonate' : answers.boardContext === 'rigid-top' ? 'pom' : 'fr4';
    return {
      name: 'Lightly Tuned Clean',
      mods: { ...DEFAULT_MOD_RACK, lube205g0: sw.type === 'tactile' ? 45 : 65, tapeMod: 1, caseFoam: 60, plateMaterial: plate },
    };
  }
  if (answers.soundGoal === 'marbly' || answers.soundGoal === 'creamy') return { name: BUILT_IN_MOD_PRESETS[1].name, mods: BUILT_IN_MOD_PRESETS[1].mods };
  if (answers.soundGoal === 'thock') return { name: BUILT_IN_MOD_PRESETS[2].name, mods: BUILT_IN_MOD_PRESETS[2].mods };
  if (answers.soundGoal === 'clack' || answers.soundGoal === 'crisp') return { name: BUILT_IN_MOD_PRESETS[3].name, mods: BUILT_IN_MOD_PRESETS[3].mods };
  return {};
}

export function buildSwitchModShowcases(sw: SwitchProfile, answers: QuizAnswers): ModShowcaseOption[] {
  const isTactile = sw.type === 'tactile';
  const isClicky = sw.type === 'clicky';
  const isSilent = sw.type === 'silent';

  const boardPlate = answers.boardContext === 'flex-gasket'
    ? 'polycarbonate'
    : answers.boardContext === 'rigid-top'
      ? 'pom'
      : 'fr4';

  const stockOption: ModShowcaseOption = {
    id: 'stock-clean',
    name: 'Stock Baseline',
    tagline: 'Pure switch character with light case dampening only',
    soundCharacter: sw.factoryLubed ? 'Clean factory feel' : 'Honest raw acoustics',
    difficulty: 'Zero Prep',
    mods: { ...DEFAULT_MOD_RACK, caseFoam: answers.environment === 'office' ? 65 : 25, plateMaterial: boardPlate, keycapProfile: 'pbt-cherry' },
    buildTips: [
      sw.factoryLubed
        ? `${sw.name} comes factory-lubed, so mounting straight onto your ${boardPlate.toUpperCase()} plate keeps assembly effortless.`
        : `Running ${sw.name} dry preserves raw stem snap, though subtle spring ping may appear on stiff ${answers.boardContext === 'rigid-top' ? 'top/tray' : 'metal'} cases.`,
      answers.sessionUse === 'marathon'
        ? 'Pair with thick 1.5mm Cherry-profile PBT keycaps for comfortable, low-fatigue marathon typing.'
        : 'Pair with thick 1.5mm Cherry-profile PBT keycaps for balanced everyday acoustics.',
    ],
    recommendedForGoal: answers.modPreference === 'stock',
  };

  const lubeAndFilmOption: ModShowcaseOption = {
    id: 'lube-film-precision',
    name: isTactile ? 'Rail Lube + Switch Films' : isClicky ? 'Spring Oil + Tight Film' : 'Krytox 205g0 + Films',
    tagline: isTactile
      ? 'Preserves crisp tactile bump while eliminating rail scratch & wobble'
      : isClicky
        ? 'Silences metallic spring ring without dulling the click bar'
        : 'Classic smooth acoustic polish with tightened housing tolerances',
    soundCharacter: 'Silky, low-scratch, tighter pitch',
    difficulty: 'Easy Mod',
    mods: {
      ...DEFAULT_MOD_RACK,
      bypassed: false, peFoam: 0, lube205g0: isClicky ? 25 : isTactile ? 55 : 85,
      tapeMod: 1, switchFilm: true, caseFoam: 70, plateMaterial: 'fr4', keycapProfile: 'pbt-cherry',
      mountStyle: 'gasket', stabTuning: 'tuned',
    },
    buildTips: [
      isTactile
        ? 'Brush Tribosys 3203 or light Krytox 205g0 strictly on stem rails & spring ends—avoid the tactile legs so the bump stays sharp.'
        : isClicky
          ? 'Bag-lube springs with Krytox GPL 105 oil only; never put thick grease near a click bar or click jacket.'
          : 'Apply a thin translucent coat of Krytox 205g0 on rails, center pole, and housing sliders plus 0.3mm Deskeys films.',
      'Mount on an FR4 plate for a warm, centered tonal floor without harsh metallic glare.',
    ],
    recommendedForGoal: answers.modPreference === 'light-tune' || answers.environment === 'streamer',
  };

  const peMarblyOption: ModShowcaseOption = {
    id: 'pe-tape-marbly',
    name: 'PE Foam + 2L Tempest Tape',
    tagline: 'Poppy 2.3 kHz raindrop resonance over flexible PC plate',
    soundCharacter: 'Marbly, bubbly, lively pop',
    difficulty: 'Full Build',
    mods: {
      ...DEFAULT_MOD_RACK,
      bypassed: false, peFoam: isClicky ? 40 : 88, lube205g0: isClicky ? 20 : isTactile ? 55 : 75,
      tapeMod: 2, switchFilm: true, caseFoam: 75, plateMaterial: 'polycarbonate', keycapProfile: 'pbt-cherry',
      mountStyle: 'gasket', stabTuning: 'tuned',
    },
    buildTips: [
      'Place a 0.5mm PE switch pad sheet between the PCB and switches to boost the signature 2.3 kHz marbly transient.',
      'Add 2 layers of painter’s tape on the back of the PCB and mount on polycarbonate for soft flex.',
    ],
    recommendedForGoal: answers.soundGoal === 'marbly' || answers.soundGoal === 'creamy',
  };

  const deepThockOption: ModShowcaseOption = {
    id: 'deep-thock-rig',
    name: isSilent ? 'Maximum Library Mute Rig' : 'Deep Thock Rig (POM + SA)',
    tagline: isSilent
      ? 'Full case foam, soft polycarbonate plate, and damped return'
      : 'Tall ABS SA caps, 3-layer tape, and POM plate for maximum bass body',
    soundCharacter: isSilent ? 'Ultra-quiet muted thud' : 'Warm, deep low-end thock',
    difficulty: 'Full Build',
    mods: {
      ...DEFAULT_MOD_RACK,
      bypassed: false, peFoam: isSilent ? 20 : 35, lube205g0: isClicky ? 25 : 90, tapeMod: 3,
      switchFilm: true, caseFoam: 95, plateMaterial: isSilent ? 'polycarbonate' : 'pom', keycapProfile: isSilent ? 'pbt-cherry' : 'abs-sa',
      mountStyle: 'gasket', stabTuning: 'tuned',
    },
    buildTips: [
      isSilent
        ? 'Pack the case cavity with poron foam and pair with a polycarbonate plate to keep desk resonance near-silent.'
        : 'Use a POM plate + 3 layers of Tempest tape + tall SA-profile keycaps to shift resonance below 240 Hz.',
      'High-density case foam absorbs hollow metallic reflections while keeping the bottom-out rich.',
    ],
    recommendedForGoal: answers.soundGoal === 'thock' || answers.soundGoal === 'muted' || answers.environment === 'office',
  };

  const crispClackOption: ModShowcaseOption = {
    id: 'no-foam-clack',
    name: 'No-Foam Brass Clack',
    tagline: 'Unmuted upper harmonics and crisp high-projection snap',
    soundCharacter: 'Bright, punchy, articulate clack',
    difficulty: 'Easy Mod',
    mods: {
      ...DEFAULT_MOD_RACK,
      bypassed: false, peFoam: 0, lube205g0: isClicky ? 15 : 30, tapeMod: 0,
      switchFilm: true, caseFoam: 0, plateMaterial: 'brass', keycapProfile: 'pbt-cherry',
      mountStyle: 'top', stabTuning: 'tuned',
    },
    buildTips: [
      'Skip PE foam and tape completely so the natural housing material and brass plate project clearly.',
      'Film the switch housings to eliminate plastic rattle without muting bright clack energy.',
    ],
    recommendedForGoal: answers.soundGoal === 'clack' || answers.soundGoal === 'crisp' || answers.environment === 'gaming',
  };

  const all = [stockOption, lubeAndFilmOption, peMarblyOption, deepThockOption, crispClackOption];
  return [stockOption, ...all.slice(1).sort((a, b) => Number(b.recommendedForGoal) - Number(a.recommendedForGoal))];
}
