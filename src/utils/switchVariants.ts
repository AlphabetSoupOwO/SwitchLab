import type { MergedVariantSpecs, SwitchProfile } from '../types/switch';

const GENERIC_POLYMERS = new Set(['', 'unspecified', 'unknown', 'n/a', 'none', '-']);
const PIN_TAG_RE = /\s*\((?:3\s*-?\s*pin|5\s*-?\s*pin)\)/gi;
const BARE_PIN_RE = /\b(?:3-?pin|5-?pin)\b/gi;
const KEYCAP_TAG_RE = /(?:^|[\s·\-–—])(abs|pbt)\b/i;

function uniqStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function isSpecificPolymer(value?: string): boolean {
  return Boolean(value && !GENERIC_POLYMERS.has(value.trim().toLowerCase()));
}

function formatForcePair(sw: Pick<SwitchProfile, 'actuationForce' | 'bottomOutForce'>): string {
  return `${sw.actuationForce}g / ${sw.bottomOutForce}g`;
}

function formatTravelPair(sw: Pick<SwitchProfile, 'preTravel' | 'totalTravel'>): string {
  return `${sw.preTravel.toFixed(1)} / ${sw.totalTravel.toFixed(1)}mm`;
}

function extractRecordingNotes(name: string): string[] {
  const notes: string[] = [];
  const capMatch = name.match(KEYCAP_TAG_RE)?.[1]?.toUpperCase();
  if (capMatch === 'ABS' || capMatch === 'PBT') notes.push(`${capMatch} keycaps`);
  if (/\bfull\s*travel\b/i.test(name)) notes.push('Full travel');
  else if (/\btravel\b/i.test(name)) notes.push('Travel sample');
  return notes;
}

export function stripVariantSuffixes(name: string): string {
  return name
    .replace(PIN_TAG_RE, '')
    .replace(BARE_PIN_RE, '')
    .replace(/\s+/g, ' ')
    .replace(/\(\s*\)/g, '')
    .trim();
}

export function pickClusterDisplayName(
  winner: SwitchProfile,
  losers: SwitchProfile[],
  hasNoiseNaming: (name: string) => boolean
): { displayName: string; displayBrand: string } {
  if (winner.sourceOrigin === 'curated') {
    return { displayName: winner.name, displayBrand: winner.brand };
  }
  const strippedWinner = stripVariantSuffixes(winner.name);
  if (strippedWinner && !hasNoiseNaming(strippedWinner)) {
    return { displayName: strippedWinner, displayBrand: winner.brand };
  }
  const candidates = losers
    .map((l) => ({ cleaned: stripVariantSuffixes(l.name), brand: l.brand }))
    .filter((c) => c.cleaned.length >= 4 && !hasNoiseNaming(c.cleaned));

  if (candidates.length === 0) {
    return { displayName: strippedWinner || winner.name, displayBrand: winner.brand };
  }
  // Prefer names that retain fuller branding (e.g. "Cherry MX Black" over "Cherry Black")
  candidates.sort((a, b) => {
    const aHasMx = /\bmx\b/i.test(a.cleaned) ? 1 : 0;
    const bHasMx = /\bmx\b/i.test(b.cleaned) ? 1 : 0;
    if (aHasMx !== bHasMx) return bHasMx - aHasMx;
    return b.cleaned.length - a.cleaned.length || a.cleaned.localeCompare(b.cleaned);
  });
  return { displayName: candidates[0].cleaned, displayBrand: candidates[0].brand || winner.brand };
}

export function hasMultipleMountPins(sw: Pick<SwitchProfile, 'mergedVariants'>): boolean {
  return Boolean(sw.mergedVariants && sw.mergedVariants.mountPins.length > 1);
}

export function formatMountPinsLabel(
  sw: Pick<SwitchProfile, 'mountPins' | 'mergedVariants'>,
  compact = false
): string {
  const pins = sw.mergedVariants?.mountPins;
  if (pins && pins.includes('3-pin') && pins.includes('5-pin')) {
    return compact ? '3/5-pin' : '3-pin & 5-pin';
  }
  return sw.mountPins;
}

export function formatLubeOptionsLabel(
  sw: Pick<SwitchProfile, 'factoryLubed' | 'mergedVariants'>,
  compact = false
): string {
  const opts = sw.mergedVariants?.factoryLubedOptions;
  if (opts && opts.includes(false) && opts.includes(true)) {
    return compact ? 'Dry/Lubed' : 'Dry & Factory-Lubed';
  }
  return sw.factoryLubed ? (compact ? 'Lubed' : 'Factory-Lubed') : 'Dry';
}

export function mergeVariantSpecs(
  a?: MergedVariantSpecs,
  b?: MergedVariantSpecs
): MergedVariantSpecs | undefined {
  if (!a) return b;
  if (!b) return a;
  const mountPins = (['3-pin', '5-pin'] as const).filter(
    (p) => a.mountPins.includes(p) || b.mountPins.includes(p)
  );
  const factoryLubedOptions = ([false, true] as const).filter(
    (l) => a.factoryLubedOptions.includes(l) || b.factoryLubedOptions.includes(l)
  );
  const springSpecs = uniqStrings([...(a.springSpecs || []), ...(b.springSpecs || [])]);
  const forcePairs = uniqStrings([...(a.forcePairs || []), ...(b.forcePairs || [])]);
  const travelPairs = uniqStrings([...(a.travelPairs || []), ...(b.travelPairs || [])]);
  const stems = uniqStrings([...(a.polymers?.stems || []), ...(b.polymers?.stems || [])]);
  const tops = uniqStrings([...(a.polymers?.tops || []), ...(b.polymers?.tops || [])]);
  const bottoms = uniqStrings([...(a.polymers?.bottoms || []), ...(b.polymers?.bottoms || [])]);
  const recordingNotes = uniqStrings([...(a.recordingNotes || []), ...(b.recordingNotes || [])]);
  const variantLabels = uniqStrings([...(a.variantLabels || []), ...(b.variantLabels || [])]);
  const hasPolymers = stems.length > 1 || tops.length > 1 || bottoms.length > 1;

  return {
    mountPins: [...mountPins],
    factoryLubedOptions: [...factoryLubedOptions],
    ...(springSpecs.length > 1 ? { springSpecs } : {}),
    ...(forcePairs.length > 1 ? { forcePairs } : {}),
    ...(travelPairs.length > 1 ? { travelPairs } : {}),
    ...(hasPolymers ? { polymers: { stems, tops, bottoms } } : {}),
    ...(recordingNotes.length > 0 ? { recordingNotes } : {}),
    ...(variantLabels.length > 0 ? { variantLabels } : {}),
  };
}

export function collectMergedVariantSpecs(
  winner: SwitchProfile,
  losers: SwitchProfile[]
): MergedVariantSpecs | undefined {
  const all = [winner, ...losers];
  const pinSet = new Set<'3-pin' | '5-pin'>([winner.mountPins]);
  const lubeSet = new Set<boolean>([Boolean(winner.factoryLubed)]);
  const springs: string[] = [];
  const forces: string[] = [];
  const travels: string[] = [];
  const stems: string[] = [];
  const tops: string[] = [];
  const bottoms: string[] = [];
  const recordingNotes: string[] = [];
  const variantLabels: string[] = [];

  for (const item of all) {
    pinSet.add(item.mountPins);
    lubeSet.add(Boolean(item.factoryLubed));
    if (item.mergedVariants) {
      for (const p of item.mergedVariants.mountPins) pinSet.add(p);
      for (const l of item.mergedVariants.factoryLubedOptions) lubeSet.add(l);
      springs.push(...(item.mergedVariants.springSpecs || []));
      forces.push(...(item.mergedVariants.forcePairs || []));
      travels.push(...(item.mergedVariants.travelPairs || []));
      stems.push(...(item.mergedVariants.polymers?.stems || []));
      tops.push(...(item.mergedVariants.polymers?.tops || []));
      bottoms.push(...(item.mergedVariants.polymers?.bottoms || []));
      recordingNotes.push(...(item.mergedVariants.recordingNotes || []));
      variantLabels.push(...(item.mergedVariants.variantLabels || []));
    }
    if (item.springSpec) springs.push(item.springSpec);
    forces.push(formatForcePair(item));
    travels.push(formatTravelPair(item));
    if (isSpecificPolymer(item.stemMaterial)) stems.push(item.stemMaterial);
    if (isSpecificPolymer(item.topHousing)) tops.push(item.topHousing);
    if (isSpecificPolymer(item.bottomHousing)) bottoms.push(item.bottomHousing);
    recordingNotes.push(...extractRecordingNotes(item.name));
    variantLabels.push(item.name);
  }

  const mountPins = (['3-pin', '5-pin'] as const).filter((p) => pinSet.has(p));
  const factoryLubedOptions = ([false, true] as const).filter((l) => lubeSet.has(l));
  const uSprings = uniqStrings(springs);
  const uForces = uniqStrings(forces);
  const uTravels = uniqStrings(travels);
  const uStems = uniqStrings(stems);
  const uTops = uniqStrings(tops);
  const uBottoms = uniqStrings(bottoms);
  const uNotes = uniqStrings(recordingNotes);
  const uLabels = uniqStrings(variantLabels);
  const hasPolymerDiff = uStems.length > 1 || uTops.length > 1 || uBottoms.length > 1;

  const hasMeaningfulVariant =
    mountPins.length > 1 ||
    factoryLubedOptions.length > 1 ||
    uSprings.length > 1 ||
    uForces.length > 1 ||
    uTravels.length > 1 ||
    hasPolymerDiff ||
    uNotes.length > 0;

  if (!hasMeaningfulVariant) return undefined;

  return {
    mountPins: [...mountPins],
    factoryLubedOptions: [...factoryLubedOptions],
    ...(uSprings.length > 1 ? { springSpecs: uSprings } : {}),
    ...(uForces.length > 1 ? { forcePairs: uForces } : {}),
    ...(uTravels.length > 1 ? { travelPairs: uTravels } : {}),
    ...(hasPolymerDiff ? { polymers: { stems: uStems, tops: uTops, bottoms: uBottoms } } : {}),
    ...(uNotes.length > 0 ? { recordingNotes: uNotes } : {}),
    ...(uLabels.length > 1 ? { variantLabels: uLabels } : {}),
  };
}

export function describePreservedSpecs(loser: SwitchProfile, winner: SwitchProfile): string[] {
  const tags: string[] = [];
  if (loser.mountPins !== winner.mountPins) tags.push(loser.mountPins);
  if (Boolean(loser.factoryLubed) !== Boolean(winner.factoryLubed)) {
    tags.push(loser.factoryLubed ? 'Factory-lubed' : 'Dry stock');
  }
  const loserForce = formatForcePair(loser);
  if (loserForce !== formatForcePair(winner)) tags.push(loserForce);
  const loserTravel = formatTravelPair(loser);
  if (loserTravel !== formatTravelPair(winner)) tags.push(loserTravel);
  if (loser.springSpec && loser.springSpec.toLowerCase() !== winner.springSpec.toLowerCase()) {
    tags.push(loser.springSpec);
  }
  if (isSpecificPolymer(loser.stemMaterial) && loser.stemMaterial.toLowerCase() !== winner.stemMaterial.toLowerCase()) {
    tags.push(`Stem: ${loser.stemMaterial}`);
  }
  if (isSpecificPolymer(loser.topHousing) && loser.topHousing.toLowerCase() !== winner.topHousing.toLowerCase()) {
    tags.push(`Top: ${loser.topHousing}`);
  }
  if (isSpecificPolymer(loser.bottomHousing) && loser.bottomHousing.toLowerCase() !== winner.bottomHousing.toLowerCase()) {
    tags.push(`Bot: ${loser.bottomHousing}`);
  }
  for (const note of extractRecordingNotes(loser.name)) tags.push(note);
  return uniqStrings(tags);
}

export function summarizeMergedVariants(variants?: MergedVariantSpecs): string[] {
  if (!variants) return [];
  const pills: string[] = [];
  if (variants.mountPins.length > 1) pills.push('3-pin & 5-pin');
  if (variants.factoryLubedOptions.length > 1) pills.push('Dry & Factory-Lubed');
  if (variants.forcePairs && variants.forcePairs.length > 1) pills.push(`${variants.forcePairs.length} weight specs`);
  if (variants.travelPairs && variants.travelPairs.length > 1) pills.push(`${variants.travelPairs.length} travel specs`);
  if (variants.springSpecs && variants.springSpecs.length > 1) pills.push(`${variants.springSpecs.length} spring specs`);
  if (variants.polymers) pills.push('Alt polymers');
  if (variants.recordingNotes && variants.recordingNotes.length > 0) pills.push(...variants.recordingNotes);
  return pills;
}
