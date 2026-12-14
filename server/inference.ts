import type { AcousticSignature, SoundProfile, SwitchType } from '../src/types/switch.ts';
import { inferSoundFromMetrics } from '../src/utils/switchProfiler.ts';

export function inferSwitchType(rawType: string, name: string): SwitchType {
  const combined = `${rawType} ${name}`.toLowerCase();
  if (/silent|quiet|mute|whisper|dolphin|bobagum|shrimp|gum|hedgehog|lichi|sea salt silent/.test(combined)) return 'silent';
  if (/click|blue|jade|navy|box white|sherbet|box pink|aristotle|phoenix|amber/.test(combined) && !/navy blue/.test(combined)) return 'clicky';
  if (/tactile|brown|panda|boba u4|u4t|clear|zealio|kiwi|kangaroo|quinn|azure|dragon|blueberry|sunflower|anubis|t1|holy|koala|penguin|moyus|neapolitan/.test(combined)) return 'tactile';
  return 'linear';
}

export function inferSpringSpec(name: string, bottomOutForce: number, record: Record<string, unknown> = {}): string {
  if (typeof record.spring === 'string' && record.spring.trim().length > 2) return record.spring.trim().slice(0, 40);
  const lower = name.toLowerCase();
  if (/triple[- ]?stage|3[- ]?stage/.test(lower)) return `${bottomOutForce}g Triple-Stage`;
  if (/dual[- ]?stage|double[- ]?stage|2[- ]?stage|22mm/.test(lower)) return `${bottomOutForce}g Dual-Stage 22mm`;
  if (/prog|progressive/.test(lower)) return `${bottomOutForce}g Progressive`;
  if (/slow|tx long|18mm|20mm|long spring/.test(lower)) return `${bottomOutForce}g Extended Long`;
  if (/hmx|bsun|keygeek|swk|morandi/.test(lower)) return `${bottomOutForce}g 20–22mm Single-Stage`;
  if (/gold|zeal|ink|oil king/.test(lower)) return `${bottomOutForce}g Gold-Plated`;
  return `${bottomOutForce}g Stainless`;
}

export function inferMountPins(name: string, record: Record<string, unknown> = {}): '3-pin' | '5-pin' {
  const raw = `${String(record.mount || record.pins || '')} ${name}`.toLowerCase();
  if (/3[- ]?pin|plate[- ]?mount|akko cs|outemu/.test(raw) && !/5[- ]?pin|pcb/.test(raw)) return '3-pin';
  return '5-pin';
}

export function inferEstimatedPrice(name: string, brand: string, stem: string, bottomHousing: string): number {
  const lower = `${brand} ${name} ${stem} ${bottomHousing}`.toLowerCase();
  if (/zeal|nixie|tealio|sakurio|roselio|zilents|holy panda/.test(lower)) return 0.95;
  if (/gazzew|boba|ink|cherry|oil king|banana split|tangerine|c3|novelkeys|cream/.test(lower)) return 0.65;
  if (/hmx|bsun|keygeek|swk|vertex|wuque|jwk|durock|ttc|kailh box/.test(lower)) return 0.45;
  if (/akko|ktt|outemu|gateron pro|milky|leobog/.test(lower)) return 0.28;
  return 0.42;
}

export function inferHardwareSpecs(name: string, type: SwitchType, record: Record<string, unknown> = {}) {
  const lower = name.toLowerCase();
  const forceObj = (record.force && typeof record.force === 'object' ? record.force : {}) as Record<string, unknown>;
  const travelObj = (record.travel && typeof record.travel === 'object' ? record.travel : {}) as Record<string, unknown>;
  const parsedWeight = Number(lower.match(/\b([3-9]\d(?:\.\d)?)\s*g\b/)?.[1] || 0);

  let act = Number(forceObj.actuation || record.actuation_force || record.actuationForce || 0);
  let bot = Number(forceObj.bottom_out || forceObj.peak || record.bottom_out_force || record.bottomOutForce || 0);
  if (!act && parsedWeight) act = Math.max(32, Math.round(parsedWeight * 0.8));
  if (!bot && parsedWeight) bot = Math.round(parsedWeight);
  if (!act) act = /red|silver|speed|matcha/.test(lower) ? 45 : /black|dark|heavy/.test(lower) ? 60 : type === 'clicky' ? 50 : type === 'tactile' ? 53 : 50;
  if (!bot) bot = /red|silver|speed/.test(lower) ? 55 : /black|dark|heavy/.test(lower) ? 72 : Math.round(act + 12);

  const isSpeed = /speed|silver|rapid|trigger/.test(lower);
  const isLongPole = /long[- ]?pole|hmx|bsun|keygeek|swk|cream|oil|sonja|ktt|morandi|u4t|vertex|matcha/.test(lower);
  const isLowProfile = /choc|low[- ]?profile/.test(lower);

  const pre = Number(travelObj.actuation || record.pre_travel || record.preTravel || (isLowProfile ? 1.3 : isSpeed ? 1.2 : 2.0));
  const tot = Number(travelObj.bottom_out || record.total_travel || record.totalTravel || (isLowProfile ? 2.8 : isSpeed ? 3.4 : isLongPole ? 3.5 : 4.0));

  const stemMaterial = String(
    record.stem || (/ly\b/.test(lower) ? 'LY' : /uhmwpe|pe\b/.test(lower) ? 'UHMWPE' : /pok/.test(lower) ? 'POK' : /upe/.test(lower) ? 'UPE' : /t2|p3/.test(lower) ? 'Modified POM' : 'POM')
  ).slice(0, 32);
  const topHousing = String(
    record.top_housing || record.topHousing || (/ink|oil|milky|nylon|boba|u4|cherry|nixie/.test(lower) ? 'Nylon PA66' : /pa12|hmx/.test(lower) ? 'PA12 Nylon' : /pc|poly|ice|aqua|clear|tangerine/.test(lower) ? 'Polycarbonate' : 'Polycarbonate / Nylon')
  ).slice(0, 36);
  const bottomHousing = String(
    record.bottom_housing || record.bottomHousing || (/ink|oil/.test(lower) ? 'Ink Nylon' : /pa12|hmx/.test(lower) ? 'PA12 Nylon' : /pom|cream/.test(lower) ? 'POM' : /pa66|nylon|boba|u4|cherry/.test(lower) ? 'PA66 Nylon' : 'Nylon')
  ).slice(0, 36);
  const factoryLubed = Boolean(record.factory_lubed ?? record.lubed ?? /pro|oil|hmx|bsun|keygeek|swk|vertex|v3|morandi|jade|pre[- ]?lubed|g pro|milky pro/.test(lower));

  return {
    actuationForce: Math.max(25, Math.min(110, Math.round(act))),
    bottomOutForce: Math.max(30, Math.min(130, Math.round(bot))),
    preTravel: Number(Math.max(1.0, Math.min(3.0, pre)).toFixed(1)),
    totalTravel: Number(Math.max(2.5, Math.min(4.5, tot)).toFixed(1)),
    stemMaterial,
    topHousing,
    bottomHousing,
    factoryLubed,
  };
}

export function inferAcousticSignature(
  type: SwitchType,
  bottomOutForce: number,
  name: string,
  specs?: { totalTravel?: number; factoryLubed?: boolean; bottomHousing?: string; stemMaterial?: string; springRateGfPerMm?: number; tactileDropPct?: number }
): AcousticSignature {
  const lower = `${name} ${specs?.bottomHousing || ''} ${specs?.stemMaterial || ''}`.toLowerCase();
  const isNylon = /ink|oil|milky|boba|nylon|pa66/.test(lower);
  const isPa12 = /pa12|hmx|bsun|keygeek|pok/.test(lower);
  const isPom = /cream|pom|morandi/.test(lower);
  const isLongPole = (specs?.totalTravel ?? 4.0) <= 3.65;
  const baseHz =
    type === 'silent' ? 138 : isNylon ? 174 : isPa12 ? 258 : isPom ? 292 : type === 'clicky' ? 324 : Math.max(165, Math.min(340, 355 - bottomOutForce * 1.75));
  const adjustedHz = Math.round(baseHz * (isLongPole && type !== 'silent' ? 1.07 : 1));
  const lubed = Boolean(specs?.factoryLubed);
  const crispBoost = (specs?.tactileDropPct ?? 0) >= 22 ? 0.1 : 0;

  return {
    fundamentalHz: adjustedHz,
    clickHz: type === 'clicky' ? (/box|bar/.test(lower) ? 4150 : 3750) : type === 'tactile' ? 1850 : isPa12 ? 1680 : 1420,
    bottomOutHz: type === 'silent' ? 270 : isNylon ? 450 : isLongPole ? 860 : 760,
    topOutHz: type === 'silent' ? 520 : type === 'clicky' ? 3100 : isPom || isPa12 ? 2140 : 1780,
    decayMs: type === 'silent' ? 24 : type === 'clicky' ? 56 : isLongPole ? 35 : 42,
    scratchFactor: lubed ? 0.08 : /cherry|outemu/.test(lower) ? 0.31 : /ly|uhmwpe|upe/.test(lower) ? 0.11 : 0.16,
    pingFactor: lubed ? 0.08 : /cherry|outemu/.test(lower) ? 0.26 : 0.14,
    clickPresence: Number(Math.min(0.95, (type === 'clicky' ? 0.92 : type === 'tactile' ? 0.52 : type === 'silent' ? 0.06 : isLongPole ? 0.38 : 0.22) + crispBoost).toFixed(2)),
    thockBias: type === 'silent' ? 0.76 : isNylon ? 0.85 : isPom || isPa12 ? 0.42 : 0.54,
  };
}

export function inferSoundProfile(type: SwitchType, sig: AcousticSignature): SoundProfile {
  return inferSoundFromMetrics(type, sig);
}

export { extractCurveMetrics, parseForceCsv, parseForceCsvWithMeta } from './curveParser.ts';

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
