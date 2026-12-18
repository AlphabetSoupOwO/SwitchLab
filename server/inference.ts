import type { AcousticSignature, SoundProfile, SwitchType } from '../src/types/switch.ts';
import { inferSoundFromMetrics } from '../src/utils/switchProfiler.ts';

export {
  inferEstimatedPrice,
  inferHardwareSpecs,
  inferMountPins,
  inferSpringSpec,
  inferSwitchType,
} from './inferenceSpecs.ts';
export { extractCurveMetrics, parseForceCsv, parseForceCsvWithMeta } from './curveParser.ts';

export function inferAcousticSignature(
  type: SwitchType,
  bottomOutForce: number,
  name: string,
  specs?: {
    totalTravel?: number;
    preTravel?: number;
    factoryLubed?: boolean;
    topHousing?: string;
    bottomHousing?: string;
    stemMaterial?: string;
    springRateGfPerMm?: number;
    tactileDropPct?: number;
  }
): AcousticSignature {
  const nameLow = name.toLowerCase();
  const topLow = (specs?.topHousing || '').toLowerCase();
  const botLow = (specs?.bottomHousing || '').toLowerCase();
  const stemLow = (specs?.stemMaterial || '').toLowerCase();
  const combined = `${nameLow} ${topLow} ${botLow} ${stemLow}`;

  const isHe = /\bhe\b|magnetic|hall[- ]?effect|lekker/.test(nameLow);
  const isPcTop = /polycarbonate|\bpc\b|milky/.test(topLow);
  const isFullNylon = (!isPcTop && /nylon|pa66|ink|boba|oil/.test(topLow) && /nylon|pa66|ink|boba|oil/.test(botLow)) ||
    /\b(ink|oil king|boba|u4t|nixie|mx black|black hyperglide|full nylon)\b/.test(nameLow);
  const isPa12Pop = /pa12|hmx|bsun|keygeek|swk|pok|vertex|zaku/.test(combined);
  const isFullPom = (/pom/.test(topLow) && /pom/.test(botLow)) || /\b(cream|full pom)\b/.test(nameLow);
  const isFullPc = (/polycarbonate|\bpc\b/.test(topLow) && /polycarbonate|\bpc\b/.test(botLow)) || /\b(aqua king|ice candy|everglide water)\b/.test(nameLow);
  const isPcNylonHybrid = !isFullNylon && !isPa12Pop && !isFullPom && !isFullPc &&
    (isPcTop || /nylon/.test(botLow));

  const totalTravel = specs?.totalTravel ?? 4.0;
  const isLongPole = totalTravel <= 3.65;
  const lubed = Boolean(specs?.factoryLubed);
  const isSmoothPolymer = /\b(ly|uhmwpe|upe|pok|hpe)\b/.test(stemLow);
  const forceShiftHz = (58 - Math.max(35, Math.min(85, bottomOutForce))) * 1.1;

  let baseHz = 232 + forceShiftHz;
  if (type === 'silent') baseHz = 136 + forceShiftHz * 0.35;
  else if (type === 'clicky') baseHz = 318 + forceShiftHz * 0.45;
  else if (isFullNylon) baseHz = 182 + forceShiftHz * 0.55;
  else if (isPa12Pop) baseHz = 252 + forceShiftHz * 0.55;
  else if (isFullPom) baseHz = 286 + forceShiftHz * 0.5;
  else if (isFullPc) baseHz = 274 + forceShiftHz * 0.5;
  else if (isPcNylonHybrid) baseHz = 228 + forceShiftHz * 0.7;

  const poleMult = isLongPole && type !== 'silent' ? 1.06 : 1;
  const fundamentalHz = Math.round(Math.max(115, Math.min(365, baseHz * poleMult)));

  const bottomOutHz =
    type === 'silent' ? 265
      : isFullNylon ? (isLongPole ? 540 : 465)
        : isPa12Pop ? 860
          : isFullPom || isFullPc ? 840
            : isLongPole ? 760 : 640;

  const topOutHz =
    type === 'silent' ? 510
      : type === 'clicky' ? 3050
        : isPa12Pop || isFullPom || isFullPc ? 2180
          : isFullNylon ? 1480 : 1820;

  const clickHz =
    type === 'clicky' ? (/box|bar|clickiez/.test(nameLow) ? 4180 : 3720)
      : type === 'tactile' ? ((specs?.tactileDropPct ?? 0) >= 20 ? 2050 : 1780)
        : isPa12Pop ? 1820 : isLongPole ? 1680 : 1380;

  const decayMs =
    type === 'silent' ? 24
      : type === 'clicky' ? 55
        : isLongPole ? 35
          : isFullNylon ? 40 : 43;

  const scratchFactor =
    type === 'silent' ? 0.08
      : isHe ? 0.06
        : lubed ? (isSmoothPolymer ? 0.07 : 0.09)
          : /cherry|outemu/.test(nameLow) ? 0.30
            : isSmoothPolymer ? 0.11 : 0.17;

  const pingFactor =
    type === 'silent' ? 0.06
      : isHe ? 0.06
        : lubed ? 0.08
          : /cherry|outemu/.test(nameLow) ? 0.25 : 0.14;

  const crispBoost = (specs?.tactileDropPct ?? 0) >= 22 ? 0.11 : 0;
  const clickPresence = Number(
    Math.min(
      0.95,
      (type === 'clicky' ? 0.91 : type === 'tactile' ? 0.50 : type === 'silent' ? 0.06 : isPa12Pop ? 0.40 : isLongPole ? 0.35 : 0.21) + crispBoost
    ).toFixed(2)
  );

  const thockBias = Number(
    Math.max(
      0.18,
      Math.min(
        0.92,
        type === 'silent' ? 0.78
          : type === 'clicky' ? 0.24
            : isFullNylon ? 0.82
              : isPcNylonHybrid ? (bottomOutForce >= 60 ? 0.64 : 0.56)
                : isPa12Pop ? 0.44
                  : isFullPom || isFullPc ? 0.38 : 0.52
      )
    ).toFixed(2)
  );

  return { fundamentalHz, clickHz, bottomOutHz, topOutHz, decayMs, scratchFactor, pingFactor, clickPresence, thockBias };
}

export function inferSoundProfile(type: SwitchType, sig: AcousticSignature): SoundProfile {
  return inferSoundFromMetrics(type, sig);
}

export function pickVisualColors(name: string, type: SwitchType) {
  const lower = name.toLowerCase();
  if (/red|crimson|ruby/.test(lower)) return { stem: '#EF4444', topHousing: '#1F242B', bottomHousing: '#15181C', housingOpacity: 0.85 };
  if (/blue|azure|cobalt/.test(lower)) return { stem: '#0EA5E9', topHousing: '#1F242B', bottomHousing: '#15181C', housingOpacity: 0.9 };
  if (/brown|chocolate/.test(lower)) return { stem: '#92400E', topHousing: '#1F242B', bottomHousing: '#15181C', housingOpacity: 0.9 };
  if (/yellow|banana|honey/.test(lower)) return { stem: '#FACC15', topHousing: '#E5E7EB', bottomHousing: '#D1D5DB', housingOpacity: 0.85 };
  if (/green|jade|matcha|kiwi/.test(lower)) return { stem: '#10B981', topHousing: '#D1FAE5', bottomHousing: '#E5E7EB', housingOpacity: 0.6 };
  if (/orange|panda|tangerine/.test(lower)) return { stem: '#F97316', topHousing: '#FED7AA', bottomHousing: '#FDBA74', housingOpacity: 0.7 };
  if (/purple|lavender|zeal|violet/.test(lower)) return { stem: '#A855F7', topHousing: '#E9D5FF', bottomHousing: '#D8B4FE', housingOpacity: 0.6 };
  if (/pink|rose|sakura/.test(lower)) return { stem: '#F472B6', topHousing: '#FCE7F3', bottomHousing: '#FBCFE8', housingOpacity: 0.7 };
  if (type === 'clicky') return { stem: '#38BDF8', topHousing: '#CBD5E1', bottomHousing: '#94A3B8', housingOpacity: 0.7 };
  if (type === 'tactile') return { stem: '#F59E0B', topHousing: '#334155', bottomHousing: '#1E293B', housingOpacity: 0.88 };
  return { stem: '#E2E8F0', topHousing: '#27272A', bottomHousing: '#18181B', housingOpacity: 0.88 };
}
