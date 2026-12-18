import type { SwitchType } from '../src/types/switch.ts';

export function inferSwitchType(rawType: string, name: string): SwitchType {
  const combined = `${rawType} ${name}`.toLowerCase();
  if (/silent|quiet|mute|whisper|dolphin|bobagum|shrimp|gum|hedgehog|lichi|sea salt silent|nightcall|haimu heartbeat/.test(combined)) return 'silent';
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
  if (/hmx|bsun|keygeek|swk|morandi|vertex/.test(lower)) return `${bottomOutForce}g 20–22mm Single-Stage`;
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
  if (/zeal|nixie|tealio|sakurio|roselio|zilent|holy panda|clickiez|nixdork/.test(lower)) return 0.95;
  if (/gazzew|boba|ink|cherry|oil king|banana split|tangerine|c3|novelkeys|cream|prevail|epsilon|zaku|alpaca/.test(lower)) return 0.64;
  if (/hmx|bsun|keygeek|swk|vertex|wuque|ws |jwk|durock|ttc|kailh box|everglide|invokeys|lekker|he\b/.test(lower)) return 0.46;
  if (/akko|ktt|outemu|gateron pro|g pro|milky|leobog|ciy|huano|kang white/.test(lower)) return 0.28;
  return 0.42;
}

export function inferHardwareSpecs(name: string, type: SwitchType, record: Record<string, unknown> = {}) {
  const lower = name.toLowerCase();
  const forceObj = (record.force && typeof record.force === 'object' ? record.force : {}) as Record<string, unknown>;
  const travelObj = (record.travel && typeof record.travel === 'object' ? record.travel : {}) as Record<string, unknown>;

  const pairMatch = lower.match(/\b([2-9]\d|1[0-2]\d)\s*\/\s*([3-9]\d|1[0-3]\d)\s*g(?:f)?\b/);
  const singleWeight = Number(lower.match(/\b([2-9]\d(?:\.\d)?|1[0-2]\d(?:\.\d)?)\s*g(?:f)?\b/)?.[1] || 0);

  let act = Number(forceObj.actuation || record.actuation_force || record.actuationForce || 0);
  let bot = Number(forceObj.bottom_out || forceObj.peak || record.bottom_out_force || record.bottomOutForce || 0);
  if (!act && pairMatch) act = Number(pairMatch[1]);
  if (!bot && pairMatch) bot = Number(pairMatch[2]);
  if (!act && singleWeight) act = Math.max(28, Math.round(singleWeight * 0.8));
  if (!bot && singleWeight) bot = Math.round(singleWeight);

  if (!act) {
    act = /red|silver|speed|matcha|peach|clear/.test(lower) ? 45
      : /black|dark|heavy|grey|green/.test(lower) ? 60
      : type === 'clicky' ? 50 : type === 'tactile' ? 53 : 48;
  }
  if (!bot) {
    bot = /red|silver|speed/.test(lower) ? Math.max(act + 10, 55)
      : /black|dark|heavy/.test(lower) ? Math.max(act + 12, 72)
      : Math.round(act + (type === 'tactile' ? 14 : 12));
  }
  if ((type === 'linear' || type === 'silent') && bot <= act + 2) {
    bot = act + 10;
  }

  const isSpeed = /speed|silver|rapid|trigger/.test(lower);
  const isLongPole = /long[- ]?pole|hmx|bsun|keygeek|swk|cream|oil|sonja|ktt|morandi|u4t|vertex|matcha|zaku/.test(lower);
  const isLowProfile = /choc|low[- ]?profile/.test(lower);

  const pre = Number(travelObj.actuation || record.pre_travel || record.preTravel || (isLowProfile ? 1.3 : isSpeed ? 1.2 : 2.0));
  let tot = Number(travelObj.bottom_out || record.total_travel || record.totalTravel || (isLowProfile ? 2.8 : isSpeed ? 3.4 : isLongPole ? 3.5 : 4.0));
  if (tot <= pre + 0.4) tot = Math.min(4.2, pre + 1.2);

  const stemMaterial = String(
    record.stem || (/ly\b/.test(lower) ? 'LY' : /uhmwpe|\bpe\b/.test(lower) ? 'UHMWPE' : /pok/.test(lower) ? 'POK' : /upe/.test(lower) ? 'UPE' : /t2|p3/.test(lower) ? 'Modified POM' : 'POM')
  ).slice(0, 32);

  const topHousing = String(
    record.top_housing || record.topHousing || (
      /ink|oil|boba|u4|cherry|nixie|full nylon/.test(lower) ? 'Nylon PA66'
        : /pa12|hmx|keygeek/.test(lower) ? 'PA12 Nylon'
          : /pc|poly|ice|aqua|clear|tangerine|milky|jwk|alpaca|g pro|yellow|red/.test(lower) ? 'Polycarbonate'
            : /cream|pom/.test(lower) ? 'POM'
              : 'Polycarbonate'
    )
  ).slice(0, 36);

  const bottomHousing = String(
    record.bottom_housing || record.bottomHousing || (
      /ink|oil/.test(lower) ? 'Ink Nylon'
        : /pa12|hmx|keygeek/.test(lower) ? 'PA12 Nylon'
          : /pom|cream/.test(lower) ? 'POM'
            : /pa66|boba|u4|cherry|nixie|nylon/.test(lower) ? 'PA66 Nylon'
              : /aqua|ice|pc\b|full poly/.test(lower) ? 'Polycarbonate'
                : 'Standard Nylon'
    )
  ).slice(0, 36);

  const factoryLubed = Boolean(record.factory_lubed ?? record.lubed ?? /pro|oil|hmx|bsun|keygeek|swk|vertex|v3|morandi|jade|pre[- ]?lubed|g pro|milky pro|smoothie/.test(lower));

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
