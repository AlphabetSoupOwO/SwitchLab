import type { QuizAnswers, QuizMatch, SwitchProfile } from '../types/switch';
import { estimateSwitchCostTier } from './costPredictor';
import { getSuggestedModPair } from './quizModShowcases';
import { computeDerivedRatings } from './switchProfiler';

export function computeQuizMatches(switches: SwitchProfile[], answers: QuizAnswers): QuizMatch[] {
  const scored = switches.map((sw) => {
    const ratings = sw.ratings?.overall !== undefined ? sw.ratings : computeDerivedRatings(sw);
    const costTier = estimateSwitchCostTier(sw);
    let score = 38;
    const reasons: string[] = [];

    if (answers.soundGoal !== 'any') {
      if (sw.soundProfile === answers.soundGoal) {
        score += 24;
        reasons.push(`Natural ${sw.soundProfile} acoustic signature`);
      } else if (
        (answers.soundGoal === 'thock' && sw.acousticSignature.thockBias >= 0.65) ||
        (answers.soundGoal === 'clack' && sw.acousticSignature.fundamentalHz >= 270) ||
        (answers.soundGoal === 'marbly' && sw.soundProfile === 'creamy') ||
        (answers.soundGoal === 'creamy' && sw.soundProfile === 'marbly') ||
        (answers.soundGoal === 'crisp' && (sw.soundProfile === 'clack' || sw.soundProfile === 'marbly' || sw.type === 'clicky'))
      ) {
        score += 12;
        reasons.push(`Tunes cleanly toward ${answers.soundGoal} with board mods`);
      } else if (answers.soundGoal === 'muted' && sw.type !== 'silent') {
        score -= 22;
      }
    }

    if (answers.feelType !== 'any') {
      if (sw.type === answers.feelType) {
        score += 20;
        reasons.push(`${sw.type.charAt(0).toUpperCase() + sw.type.slice(1)} stem feel`);
      } else if (answers.feelType === 'linear' && sw.type === 'silent' && sw.name.toLowerCase().includes('red')) {
        score += 10;
      } else {
        score -= 18;
      }
    }

    const bf = sw.bottomOutForce;
    if (answers.weightClass !== 'any') {
      if (answers.weightClass === 'feather' && bf <= 52) {
        score += 12;
        reasons.push(`Feather-light ${bf}g spring prevents fatigue`);
      } else if (answers.weightClass === 'light' && bf >= 53 && bf <= 59) {
        score += 11;
        reasons.push(`Nimble ${bf}g light bottom-out`);
      } else if (answers.weightClass === 'medium' && bf >= 60 && bf <= 66) {
        score += 11;
        reasons.push(`Balanced ${bf}g daily-driver spring`);
      } else if (answers.weightClass === 'heavy' && bf >= 67) {
        score += 12;
        reasons.push(`Substantial ${bf}g heavy return cushion`);
      } else {
        score -= 6;
      }
    }

    if (answers.travelStyle === 'short-pole') {
      if (sw.totalTravel <= 3.6) { score += 10; reasons.push(`Snappy ${sw.totalTravel.toFixed(1)}mm short-pole bottom-out`); }
      else if (sw.totalTravel >= 3.9) score -= 4;
    } else if (answers.travelStyle === 'standard') {
      if (sw.totalTravel >= 3.8) { score += 9; reasons.push(`Full ${sw.totalTravel.toFixed(1)}mm cushioned stroke`); }
      else if (sw.totalTravel <= 3.5) score -= 4;
    } else if (answers.travelStyle === 'speed') {
      if (sw.preTravel <= 1.6) { score += 11; reasons.push(`Hair-trigger ${sw.preTravel.toFixed(1)}mm early actuation`); }
      else if (sw.preTravel >= 2.1) score -= 5;
    }

    if (answers.sessionUse === 'marathon' && (ratings.comfort ?? 70) >= 76 && (ratings.smoothness ?? 70) >= 74) {
      score += 8;
      reasons.push(`Built for marathon sessions (${ratings.comfort ?? 70}/100 comfort)`);
    } else if (answers.sessionUse === 'burst-gaming' && (ratings.speed ?? 70) >= 76 && sw.preTravel <= 1.95) {
      score += 9;
      reasons.push(`Fast rebound for rapid gaming inputs`);
    } else if (answers.sessionUse === 'precision-cadence' && ((ratings.control ?? 70) >= 76 || sw.type === 'tactile' || bf >= 62)) {
      score += 8;
      reasons.push(`High keypress control curbs accidental typos`);
    } else if (answers.sessionUse === 'mixed-work' && ratings.overall >= 76) {
      score += 5;
      reasons.push(`Well-rounded ${ratings.overall}/100 overall profile for mixed work`);
    }

    const topLow = sw.topHousing.toLowerCase();
    const botLow = sw.bottomHousing.toLowerCase();
    const housingText = `${topLow} ${botLow} ${sw.stemMaterial.toLowerCase()}`;
    if (answers.materialPref === 'nylon') {
      const topIsNylon = /nylon|pa66|pa12|ink/.test(topLow);
      const botIsNylon = /pa66|ink|pa12/.test(botLow);
      if (topIsNylon || botIsNylon) {
        score += 10;
        const nylonDesc = topIsNylon && botIsNylon
          ? `${sw.topHousing} / ${sw.bottomHousing}`
          : botIsNylon
            ? `${sw.bottomHousing} bottom`
            : `${sw.topHousing} top`;
        reasons.push(`Nylon-family ${nylonDesc} housing`);
      } else if (botLow.includes('nylon')) {
        score += 4;
      }
    } else if (answers.materialPref === 'long-pole' && (sw.totalTravel <= 3.7 || /long-pole|pom|ly/.test(housingText))) {
      score += 9;
      reasons.push(`Crisp ${sw.stemMaterial} stem projection`);
    } else if (answers.materialPref === 'balanced' && /polycarbonate|pc|upe/.test(housingText)) {
      score += 8;
      reasons.push(`Balanced ${sw.topHousing} / ${sw.bottomHousing} blend`);
    }

    if (answers.boardContext === 'rigid-top') {
      if (sw.acousticSignature.pingFactor <= 0.16 && (sw.factoryLubed || housingText.includes('nylon'))) {
        score += 8;
        reasons.push('Low-ping body tames stiff top/brass chassis');
      } else if (sw.acousticSignature.pingFactor > 0.25) score -= 6;
    } else if (answers.boardContext === 'flex-gasket' && (sw.soundProfile === 'marbly' || sw.soundProfile === 'creamy' || sw.totalTravel <= 3.7)) {
      score += 6;
      reasons.push('Complements a resonant flex/gasket-mount build');
    } else if (answers.boardContext === 'unknown-stock' && (sw.mountPins === '5-pin' || sw.factoryLubed)) {
      score += 6;
      reasons.push(sw.factoryLubed ? 'Stock-friendly drop-in with factory lube' : 'Stable 5-pin mount suits most hot-swap PCBs');
    }

    if (answers.environment === 'office') {
      if (sw.type === 'silent') { score += 22; reasons.push('Dampened rails ideal for shared spaces'); }
      else if (sw.type === 'clicky') score -= 34;
      else if (sw.acousticSignature.thockBias > 0.7) score += 5;
    } else if (answers.environment === 'streamer') {
      if (sw.type === 'clicky') score -= 18;
      else if (sw.acousticSignature.pingFactor <= 0.15 && sw.acousticSignature.fundamentalHz <= 265) {
        score += 8;
        reasons.push('Low metallic ping keeps open mics clean');
      }
    } else if (answers.environment === 'gaming' && sw.type === 'linear' && sw.preTravel <= 2.0 && bf <= 63) {
      score += 10;
      reasons.push('Fast linear return for rapid actuation');
    } else if (answers.environment === 'studio' && ['thock', 'marbly', 'clack'].includes(sw.soundProfile)) {
      score += 6;
      reasons.push(`Full-bodied ${sw.soundProfile} projection suits solo rooms`);
    }

    if (answers.modPreference === 'stock') {
      if (sw.factoryLubed) { score += 10; reasons.push('Clean factory lube ready out of the box'); }
      else score -= 6;
    } else if (answers.modPreference === 'light-tune' && sw.factoryLubed) {
      score += 5;
      reasons.push('Factory-lubed base needs only quick light tuning');
    } else if (answers.modPreference === 'mod-friendly' && !sw.factoryLubed && sw.acousticSignature.scratchFactor > 0.15) {
      score += 7;
      const modTip =
        sw.type === 'clicky'
          ? 'Keep rails dry to preserve click; spring oil cuts ping'
          : sw.type === 'tactile'
            ? 'Responds well to light Tribosys 3203 on rails & spring oil (avoid bump legs)'
            : sw.type === 'silent'
              ? 'Light Krytox 205g0 on rails preserves silicone dampening'
              : 'Responds well to Krytox 205g0 & films';
      reasons.push(modTip);
    }

    if (answers.budgetStance === 'budget') {
      if (costTier.tier <= 2) { score += 9; reasons.push(`High value (${costTier.symbols} ${costTier.label} tier)`); }
      else if (costTier.tier >= 4) score -= 10;
    } else if (answers.budgetStance === 'balanced') {
      if (costTier.tier === 2 || costTier.tier === 3) { score += 6; reasons.push(`Balanced value (${costTier.symbols} ${costTier.label} tier)`); }
      else if (costTier.tier === 5) score -= 5;
    } else if (answers.budgetStance === 'no-limit' && (costTier.tier >= 3 || ratings.overall >= 82)) {
      score += 7;
      reasons.push(ratings.overall >= 82 ? `High ${ratings.overall}/100 overall modeled score` : `Enthusiast ${costTier.symbols} build tier`);
    }

    if (sw.communityScore && sw.communityScore >= 70) score += Math.round((sw.communityScore - 70) / 5);
    else if (ratings.overall >= 80) score += Math.round((ratings.overall - 76) / 4);

    if (reasons.length === 0) reasons.push(`${sw.stemMaterial} stem inside ${sw.bottomHousing} housing`);
    const { name: suggestedModName, mods: suggestedMods } = getSuggestedModPair(sw, answers);

    return {
      switchProfile: sw,
      score: Math.max(30, Math.min(99, Math.round(score))),
      reasons: reasons.slice(0, 3),
      suggestedModName,
      suggestedMods,
    };
  });

  return scored.sort((a, b) => b.score - a.score || a.switchProfile.id.localeCompare(b.switchProfile.id));
}
