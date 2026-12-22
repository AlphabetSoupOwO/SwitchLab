import type { QuizAnswers, QuizMatch, QuizRecommendationSet, SwitchProfile } from '../types/switch';
import { estimateSwitchCostTier } from './costPredictor';
import { computeQuizMatches } from './quizMatchScoring';
import { deduplicateRowReasons, deduplicateTopThreeReasons } from './quizReasonDedupe';
import { computeDerivedRatings } from './switchProfiler';

function getOverallRating(sw: SwitchProfile): number {
  return (sw.ratings?.overall !== undefined ? sw.ratings : computeDerivedRatings(sw)).overall;
}

function buildValuePicks(allScored: QuizMatch[], bestMatches: QuizMatch[], answers: QuizAnswers): QuizMatch[] {
  if (bestMatches.length === 0) return [];
  const usedIds = new Set(bestMatches.map((m) => m.switchProfile.id));
  const top1 = bestMatches[0];
  const topAvgTier = bestMatches.reduce((acc, m) => acc + estimateSwitchCostTier(m.switchProfile).tier, 0) / bestMatches.length;
  const maxAllowedTier = topAvgTier <= 1.6 ? 1 : 2;
  const isQuietGoal = answers.soundGoal === 'muted' || answers.environment === 'office';

  const scoreValuePool = (scoreWindow: number, weightWindow: number) =>
    allScored
      .filter((m) => {
        const sw = m.switchProfile;
        if (usedIds.has(sw.id)) return false;
        const tier = estimateSwitchCostTier(sw).tier;
        if (tier > maxAllowedTier) return false;
        const typeOk =
          answers.feelType === 'any' ||
          sw.type === answers.feelType ||
          (isQuietGoal && sw.type === 'silent') ||
          (answers.feelType === 'linear' && sw.type === 'silent');
        if (!typeOk) return false;
        if (answers.environment === 'office' && sw.type === 'clicky') return false;
        return Math.abs(sw.bottomOutForce - top1.switchProfile.bottomOutForce) <= weightWindow && m.score >= top1.score - scoreWindow;
      })
      .map((m) => {
        const sw = m.switchProfile;
        const tier = estimateSwitchCostTier(sw);
        const overall = getOverallRating(sw);
        const top1Tier = estimateSwitchCostTier(top1.switchProfile);
        const tierGap = Math.max(0, top1Tier.tier - tier.tier);
        const sameSound = sw.soundProfile === top1.switchProfile.soundProfile || sw.soundProfile === answers.soundGoal;
        const valueScore = m.score + tierGap * 14 + (tier.tier === 1 ? 8 : 3) + (sameSound ? 8 : 0) + Math.round((overall - 70) / 3) + (sw.factoryLubed ? 4 : 0);
        const badge = tierGap > 0
          ? `${tier.symbols} ${tier.label} vs ${top1Tier.symbols}`
          : `${tier.symbols} Top Value`;

        const reasons = [
          `${m.score}% profile fit · ${tier.label} tier (${tier.symbols})`,
          sameSound ? `Shares ${sw.soundProfile} tone & ${sw.bottomOutForce}gf feel near #1` : `Close ${sw.type} ergonomics (${sw.bottomOutForce}gf) at lower tier`,
          sw.factoryLubed ? `Factory-lubed readiness (${overall}/100 overall)` : `Unlubed stock (${overall}/100 overall · ${sw.type})`,
        ];
        return { match: { ...m, badge, reasons }, valueScore };
      })
      .sort((a, b) => b.valueScore - a.valueScore || a.match.switchProfile.id.localeCompare(b.match.switchProfile.id));

  let candidates = scoreValuePool(24, 15);
  if (candidates.length < 3) candidates = scoreValuePool(36, 22);

  const picked: QuizMatch[] = [];
  const usedBrands = new Set<string>();
  for (const item of candidates) {
    if (picked.length >= 3) break;
    if (!usedBrands.has(item.match.switchProfile.brand) || candidates.length <= 4) {
      picked.push(item.match);
      usedBrands.add(item.match.switchProfile.brand);
    }
  }
  for (const item of candidates) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.switchProfile.id === item.match.switchProfile.id)) picked.push(item.match);
  }
  return picked;
}

function buildWackyPicks(
  allScored: QuizMatch[],
  excludeIds: Set<string>,
  answers: QuizAnswers,
  wackySeed: number
): QuizMatch[] {
  const pool = allScored.filter((m) => {
    const sw = m.switchProfile;
    if (excludeIds.has(sw.id)) return false;
    if (answers.environment === 'office' && sw.type === 'clicky') return false;
    return getOverallRating(sw) >= 72;
  });
  if (pool.length === 0) return [];

  const targetFeel = answers.feelType !== 'any' ? answers.feelType : 'linear';
  const targetFlipType = targetFeel === 'linear' ? 'tactile' : targetFeel === 'tactile' ? (answers.environment === 'studio' ? 'clicky' : 'linear') : 'tactile';
  const feelFlipCandidates = pool
    .filter((m) => {
      const t = m.switchProfile.type;
      if (t === targetFeel) return false;
      if (answers.environment !== 'office' && answers.soundGoal !== 'muted' && t === 'silent') return false;
      if (answers.environment === 'streamer' && t === 'clicky') return false;
      return true;
    })
    .sort((a, b) => {
      const aMatch = a.switchProfile.type === targetFlipType ? 10 : 0;
      const bMatch = b.switchProfile.type === targetFlipType ? 10 : 0;
      const aScore = getOverallRating(a.switchProfile) + aMatch - Math.abs(a.switchProfile.bottomOutForce - 60) * 0.4;
      const bScore = getOverallRating(b.switchProfile) + bMatch - Math.abs(b.switchProfile.bottomOutForce - 60) * 0.4;
      return bScore - aScore || a.switchProfile.id.localeCompare(b.switchProfile.id);
    });

  const brightGoals = new Set(['clack', 'crisp', 'marbly']);
  const polarityCandidates = pool
    .filter((m) => {
      const sp = m.switchProfile.soundProfile;
      if (answers.soundGoal === 'any') return sp === 'marbly' || sp === 'crisp';
      return brightGoals.has(answers.soundGoal) ? (sp === 'thock' || sp === 'creamy') : (sp === 'marbly' || sp === 'clack');
    })
    .sort((a, b) => getOverallRating(b.switchProfile) - getOverallRating(a.switchProfile) || a.switchProfile.id.localeCompare(b.switchProfile.id));

  const curveCandidates = pool
    .filter((m) => {
      const sw = m.switchProfile;
      if (answers.weightClass === 'feather' || answers.weightClass === 'light') return sw.bottomOutForce >= 64;
      if (answers.weightClass === 'heavy') return sw.bottomOutForce <= 53 || sw.totalTravel <= 3.4;
      return sw.totalTravel <= 3.5 || sw.bottomOutForce >= 67 || sw.bottomOutForce <= 48;
    })
    .sort((a, b) => getOverallRating(b.switchProfile) - getOverallRating(a.switchProfile) || a.switchProfile.id.localeCompare(b.switchProfile.id));

  const strategies: Array<{ list: QuizMatch[]; format: (sw: SwitchProfile) => { badge: string; reasons: string[] } }> = [
    {
      list: feelFlipCandidates,
      format: (sw) => ({
        badge: `Feel Flip · ${sw.type}`,
        reasons: [
          `Breaks from ${targetFeel} into a standout ${sw.type} stroke`,
          `Calculated hook: ${sw.bottomOutForce}gf force & ${sw.acousticSignature.fundamentalHz}Hz pitch keep comfort intuitive`,
        ],
      }),
    },
    {
      list: polarityCandidates,
      format: (sw) => ({
        badge: `Tone Twist · ${sw.soundProfile}`,
        reasons: [
          `Contrasts your ${answers.soundGoal} pick with rich ${sw.soundProfile} resonance`,
          `Calculated hook: ${getOverallRating(sw)}/100 overall rating & clean ${sw.stemMaterial} voice`,
        ],
      }),
    },
    {
      list: curveCandidates,
      format: (sw) => ({
        badge: sw.totalTravel <= 3.5 ? `Short-Pole Twist` : `Weight Curve Twist`,
        reasons: [
          `Pushes outside your normal travel/spring range (${sw.bottomOutForce}gf · ${sw.totalTravel.toFixed(1)}mm)`,
          `Calculated hook: ${sw.acousticSignature.fundamentalHz}Hz f0 · ${sw.acousticSignature.decayMs}ms decay · ${getOverallRating(sw)}/100 overall`,
        ],
      }),
    },
  ];

  const picked: QuizMatch[] = [];
  const usedIds = new Set(excludeIds);
  const usedBrands = new Set<string>();

  for (let sIdx = 0; sIdx < strategies.length; sIdx++) {
    const strat = strategies[sIdx];
    const eligible = strat.list.filter((m) => !usedIds.has(m.switchProfile.id));
    if (eligible.length === 0) continue;
    const windowSize = Math.min(4, eligible.length);
    const offset = (wackySeed + sIdx) % windowSize;
    const chosen = eligible.find((m, i) => i >= offset && !usedBrands.has(m.switchProfile.brand)) || eligible[offset];
    if (!chosen) continue;
    usedIds.add(chosen.switchProfile.id);
    usedBrands.add(chosen.switchProfile.brand);
    const info = strat.format(chosen.switchProfile);
    picked.push({ ...chosen, badge: info.badge, reasons: info.reasons });
  }

  for (const m of pool) {
    if (picked.length >= 3) break;
    if (!usedIds.has(m.switchProfile.id)) {
      usedIds.add(m.switchProfile.id);
      picked.push({
        ...m,
        badge: `Wildcard · ${m.switchProfile.soundProfile}`,
        reasons: [
          `Deviates via ${m.switchProfile.type} / ${m.switchProfile.stemMaterial} character`,
          `Calculated hook: ${getOverallRating(m.switchProfile)}/100 overall standout`,
        ],
      });
    }
  }
  return picked;
}

export function computeQuizRecommendations(
  switches: SwitchProfile[],
  answers: QuizAnswers,
  wackySeed = 0
): QuizRecommendationSet {
  const allScored = computeQuizMatches(switches, answers);
  const bestMatches = deduplicateTopThreeReasons(allScored.slice(0, 3));
  const valuePicks = deduplicateRowReasons(buildValuePicks(allScored, bestMatches, answers), 2);
  const excludeIds = new Set([...bestMatches, ...valuePicks].map((m) => m.switchProfile.id));
  const wackyPicks = deduplicateRowReasons(buildWackyPicks(allScored, excludeIds, answers, wackySeed), 2);
  return { bestMatches, valuePicks, wackyPicks };
}
