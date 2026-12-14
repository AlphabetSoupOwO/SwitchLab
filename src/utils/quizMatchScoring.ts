import { BUILT_IN_MOD_PRESETS, DEFAULT_MOD_RACK } from '../data/switches';
import type { ModRackState, QuizAnswers, QuizMatch, SwitchProfile } from '../types/switch';

export function computeQuizMatches(switches: SwitchProfile[], answers: QuizAnswers): QuizMatch[] {
  const scored = switches.map((sw) => {
    let score = 42;
    const reasons: string[] = [];

    if (answers.soundGoal !== 'any') {
      if (sw.soundProfile === answers.soundGoal) {
        score += 28;
        reasons.push(`Natural ${sw.soundProfile} acoustic signature`);
      } else if (
        (answers.soundGoal === 'thock' && sw.acousticSignature.thockBias >= 0.65) ||
        (answers.soundGoal === 'clack' && sw.acousticSignature.fundamentalHz >= 270) ||
        (answers.soundGoal === 'marbly' && sw.soundProfile === 'creamy') ||
        (answers.soundGoal === 'creamy' && sw.soundProfile === 'marbly')
      ) {
        score += 14;
        reasons.push(`Tunes cleanly toward ${answers.soundGoal} with board mods`);
      } else if (answers.soundGoal === 'muted' && sw.type !== 'silent') {
        score -= 22;
      }
    }

    if (answers.feelType !== 'any') {
      if (sw.type === answers.feelType) {
        score += 24;
        reasons.push(`${sw.type.charAt(0).toUpperCase() + sw.type.slice(1)} stem feel`);
      } else if (answers.feelType === 'linear' && sw.type === 'silent' && sw.name.toLowerCase().includes('red')) {
        score += 12;
      } else {
        score -= 18;
      }
    }

    const bf = sw.bottomOutForce;
    if (answers.weightClass !== 'any') {
      if (answers.weightClass === 'feather' && bf <= 52) {
        score += 13;
        reasons.push(`Feather-light ${bf}g spring prevents finger fatigue`);
      } else if (answers.weightClass === 'light' && bf > 50 && bf <= 59) {
        score += 12;
        reasons.push(`Nimble ${bf}g light bottom-out`);
      } else if (answers.weightClass === 'medium' && bf > 58 && bf <= 66) {
        score += 12;
        reasons.push(`Balanced ${bf}g daily-driver spring`);
      } else if (answers.weightClass === 'heavy' && bf > 65) {
        score += 13;
        reasons.push(`Substantial ${bf}g heavy return cushion`);
      } else {
        score -= 6;
      }
    }

    const housingText = `${sw.topHousing} ${sw.bottomHousing} ${sw.stemMaterial}`.toLowerCase();
    if (answers.materialPref === 'nylon' && (housingText.includes('nylon') || housingText.includes('pa66'))) {
      score += 11;
      reasons.push(`Warm ${sw.bottomHousing} housing polymer`);
    } else if (answers.materialPref === 'long-pole' && (sw.totalTravel <= 3.7 || /long-pole|pom|ly/.test(housingText))) {
      score += 11;
      reasons.push(`Crisp ${sw.totalTravel.toFixed(1)}mm / ${sw.stemMaterial} bottom-out projection`);
    } else if (answers.materialPref === 'balanced' && /polycarbonate|pc|upe/.test(housingText)) {
      score += 9;
      reasons.push(`Clean ${sw.topHousing} / ${sw.bottomHousing} blend`);
    }

    if (answers.environment === 'office') {
      if (sw.type === 'silent') {
        score += 24;
        reasons.push('Dampened rails ideal for shared spaces');
      } else if (sw.type === 'clicky') score -= 32;
      else if (sw.acousticSignature.thockBias > 0.7) score += 6;
    } else if (answers.environment === 'streamer') {
      if (sw.type === 'clicky') score -= 18;
      else if (sw.acousticSignature.pingFactor <= 0.15 && sw.acousticSignature.fundamentalHz <= 265) {
        score += 10;
        reasons.push('Low metallic ping keeps open mics clean');
      }
    } else if (answers.environment === 'gaming' && sw.type === 'linear' && sw.preTravel <= 2.0 && bf <= 63) {
      score += 14;
      reasons.push('Fast linear return for rapid actuation');
    } else if (answers.environment === 'studio' && ['thock', 'marbly', 'clack'].includes(sw.soundProfile)) {
      score += 8;
    }

    let suggestedModName: string | undefined;
    let suggestedMods: Partial<ModRackState> | undefined;
    if (answers.modPreference === 'stock') {
      if (sw.factoryLubed) {
        score += 12;
        reasons.push('Factory-lubed and ready straight out of the box');
      } else score -= 6;
      suggestedModName = 'Stock Reference';
      suggestedMods = BUILT_IN_MOD_PRESETS[0].mods;
    } else if (answers.modPreference === 'light-tune') {
      suggestedModName = 'Lightly Tuned Clean';
      suggestedMods = { ...DEFAULT_MOD_RACK, lube205g0: sw.type === 'tactile' ? 45 : 65, tapeMod: 1, caseFoam: 60, plateMaterial: 'fr4' };
      if (sw.factoryLubed) score += 6;
    } else {
      if (answers.soundGoal === 'marbly' || answers.soundGoal === 'creamy') {
        suggestedModName = 'PE Foam + Tape Marbly';
        suggestedMods = BUILT_IN_MOD_PRESETS[1].mods;
      } else if (answers.soundGoal === 'thock') {
        suggestedModName = 'Deep Thock Build';
        suggestedMods = BUILT_IN_MOD_PRESETS[2].mods;
      } else if (answers.soundGoal === 'clack' || answers.soundGoal === 'crisp') {
        suggestedModName = 'No-Foam Brass Clack';
        suggestedMods = BUILT_IN_MOD_PRESETS[3].mods;
      }
      if (!sw.factoryLubed && sw.acousticSignature.scratchFactor > 0.15) reasons.push('Responds dramatically to Krytox 205g0 & films');
    }

    if (sw.communityScore && sw.communityScore >= 70) {
      score += Math.round((sw.communityScore - 70) / 5);
      reasons.push(`Highly rated in community scorecards (${sw.communityScore}/100)`);
    }
    if (reasons.length === 0) reasons.push(`${sw.stemMaterial} stem inside ${sw.bottomHousing} housing`);

    return { switchProfile: sw, score: Math.max(32, Math.min(99, Math.round(score))), reasons: reasons.slice(0, 3), suggestedModName, suggestedMods };
  });

  return scored.sort((a, b) => b.score - a.score);
}
