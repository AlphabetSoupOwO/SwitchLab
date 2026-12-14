import { getBaselineRef } from '../data/baselineProfiles';
import type { BaselineId, SwitchDerivedRatings, SwitchProfile } from '../types/switch';
import { buildAutonomousDescription, computeDerivedRatings } from './switchProfiler';

export interface SwitchQuickSummary {
  feelBadge: string;
  soundCue: string;
  loudnessScore: number;
  loudnessLabel: string;
  effortAnalogy: string;
  shortDesc: string;
  bestFor: string;
  ratings: SwitchDerivedRatings;
}

export function estimateSwitchLoudness(sw: SwitchProfile): number {
  if (sw.type === 'silent' || sw.soundProfile === 'muted') return 1.2;
  if (sw.type === 'clicky' || sw.soundProfile === 'crisp') return 4.8;
  if (sw.bottomOutForce >= 66 || sw.soundProfile === 'clack') return 3.6;
  if (sw.soundProfile === 'thock' || sw.soundProfile === 'creamy') return 2.8;
  return 3.2;
}

const LEGACY_SCRAPE_DESC = /^(Scraped |Community specification|Scored review|Measured switch|Real sound-pack|Imported public)/i;

export function getSwitchQuickSummary(sw: SwitchProfile): SwitchQuickSummary {
  const feelBadge =
    sw.type === 'linear' ? 'Smooth Linear (No Bump)'
      : sw.type === 'tactile' ? 'Tactile Bump Feel'
        : sw.type === 'clicky' ? 'Audible Click-Bar Snap'
          : 'Silicone-Dampened Quiet';

  const soundCue =
    sw.soundProfile === 'thock' ? 'Deep, warm bass resonance'
      : sw.soundProfile === 'clack' ? 'Crisp, focused mid-high snap'
        : sw.soundProfile === 'marbly' ? 'Poppy, bubbly raindrop tone'
          : sw.soundProfile === 'creamy' ? 'Smooth, rounded everyday balance'
            : sw.soundProfile === 'muted' ? 'Soft, whisper-quiet impact'
              : 'Sharp mechanical click projection';

  const loudnessScore = estimateSwitchLoudness(sw);
  const loudnessLabel =
    loudnessScore <= 1.8 ? 'Whisper quiet — safe for shared offices & open mics'
      : loudnessScore <= 3.1 ? 'Moderate — warm, desk-friendly volume'
        : loudnessScore <= 4.0 ? 'Lively projection — crisp sound for solo desks'
          : 'Loud & assertive — best for private rooms';

  const effortAnalogy =
    sw.bottomOutForce <= 52 ? 'Feather-light — easier press than laptop keys'
      : sw.bottomOutForce <= 59 ? 'Light & nimble — rapid effortless return'
        : sw.bottomOutForce <= 65 ? 'Balanced everyday weight — guards against typos'
          : 'Firm cushion — solid spring pushback';

  const bestFor =
    sw.type === 'silent' ? 'Shared offices, late-night coding, and open calls'
      : sw.type === 'clicky' ? 'Solo setups for crisp click-bar lovers'
        : sw.type === 'tactile' ? 'Expressive typing with clear bump confirmation'
          : sw.bottomOutForce <= 58 ? 'Fast gaming and effortless rapid typing'
            : 'All-day typing with controlled bottom-out';

  const ratings = sw.ratings?.quietness !== undefined && sw.ratings?.tierGrade !== undefined
    ? sw.ratings
    : computeDerivedRatings(sw, sw.ratings?.source, sw.ratings?.basisNote);
  const hasRichDesc = sw.description && sw.description.trim().length > 18 && !LEGACY_SCRAPE_DESC.test(sw.description.trim());
  const shortDesc = hasRichDesc ? sw.description : buildAutonomousDescription(sw);

  return { feelBadge, soundCue, loudnessScore, loudnessLabel, effortAnalogy, shortDesc, bestFor, ratings };
}

export function compareSwitchToBaseline(sw: SwitchProfile, baselineId: BaselineId, effectiveWeight?: number) {
  const ref = getBaselineRef(baselineId);
  if (!ref) return null;
  const weight = effectiveWeight ?? sw.bottomOutForce;
  const pct = Math.round(((weight - ref.bottomOutForce) / ref.bottomOutForce) * 100);
  const weightDelta = Math.abs(pct) <= 5 ? `Similar weight to ${ref.shortName}` : pct > 0 ? `${pct}% heavier than ${ref.shortName}` : `${Math.abs(pct)}% lighter than ${ref.shortName}`;

  const pitchDiff = sw.acousticSignature.fundamentalHz - ref.pitchHz;
  const pitchDelta = Math.abs(pitchDiff) <= 30 ? 'Similar pitch tone' : pitchDiff < 0 ? 'Deeper, warmer bass' : 'Brighter, crisper pitch';

  const loudDiff = estimateSwitchLoudness(sw) - ref.loudnessScore;
  const loudnessDelta = Math.abs(loudDiff) <= 0.4 ? 'Comparable loudness' : loudDiff < 0 ? 'Noticeably quieter' : 'Louder projection';

  const travelDiff = sw.totalTravel - ref.totalTravel;
  const travelDelta =
    ref.totalTravel <= 1.8 && sw.totalTravel >= 3.0
      ? '~2x deeper key travel'
      : travelDiff >= 0.6
        ? `Deeper travel (+${travelDiff.toFixed(1)}mm)`
        : travelDiff <= -0.6
          ? `Shorter travel (${travelDiff.toFixed(1)}mm)`
          : `Similar ~${sw.totalTravel.toFixed(1)}mm travel`;

  return { ref, weightDelta, pitchDelta, loudnessDelta, travelDelta };
}
