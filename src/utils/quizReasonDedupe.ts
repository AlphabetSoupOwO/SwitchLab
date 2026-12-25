import type { QuizMatch, SwitchProfile } from '../types/switch';
import { computeMechanicalCalculus } from './mechanicalMath';
import { deriveSwitchIntelligence } from './switchIntelligence';
import { computeDerivedRatings } from './switchProfiler';
import { formatMountPinsLabel } from './switchVariants';

function norm(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getRatings(sw: SwitchProfile) {
  return sw.ratings?.overall !== undefined ? sw.ratings : computeDerivedRatings(sw);
}

function isUniqueExtreme(values: number[], idx: number, mode: 'min' | 'max'): boolean {
  if (values.length < 2) return false;
  const target = values[idx];
  const count = values.filter((v) => v === target).length;
  if (count !== 1) return false;
  return mode === 'min' ? target === Math.min(...values) : target === Math.max(...values);
}

function buildDifferentiators(topThree: QuizMatch[], idx: number): string[] {
  const sw = topThree[idx].switchProfile;
  const list = topThree.map((m) => m.switchProfile);
  const f0s = list.map((s) => s.acousticSignature.fundamentalHz);
  const bos = list.map((s) => s.acousticSignature.bottomOutHz);
  const forces = list.map((s) => s.bottomOutForce);
  const travels = list.map((s) => s.totalTravel);
  const smooths = list.map((s) => getRatings(s).smoothness ?? 70);
  const controls = list.map((s) => getRatings(s).control ?? 70);
  const dbas = list.map((s) => deriveSwitchIntelligence(s).estDba);
  const rates = list.map((s) => computeMechanicalCalculus(s).springRateGfPerMm);
  const out: string[] = [];

  if (isUniqueExtreme(f0s, idx, 'min')) out.push(`Deepest f₀ of Top 3 (${sw.acousticSignature.fundamentalHz} Hz fundamental)`);
  if (isUniqueExtreme(bos, idx, 'max')) out.push(`Brightest bottom-out peak of Top 3 (${sw.acousticSignature.bottomOutHz} Hz)`);
  if (isUniqueExtreme(forces, idx, 'min')) out.push(`Lightest bottom-out of Top 3 (${sw.bottomOutForce} gf)`);
  if (isUniqueExtreme(forces, idx, 'max')) out.push(`Heaviest cushion of Top 3 (${sw.bottomOutForce} gf)`);
  if (isUniqueExtreme(travels, idx, 'min')) out.push(`Shortest travel of Top 3 (${sw.totalTravel.toFixed(1)} mm)`);
  if (isUniqueExtreme(travels, idx, 'max')) out.push(`Fullest stroke of Top 3 (${sw.totalTravel.toFixed(1)} mm)`);
  if (isUniqueExtreme(smooths, idx, 'max')) out.push(`Smoothest modeled score of Top 3 (${smooths[idx]}/100)`);
  if (isUniqueExtreme(controls, idx, 'max')) out.push(`Highest control rating of Top 3 (${controls[idx]}/100)`);
  if (isUniqueExtreme(dbas, idx, 'min')) out.push(`Quietest of Top 3 (~${dbas[idx]} dBA est.)`);
  if (isUniqueExtreme(rates, idx, 'min')) out.push(`Flattest spring curve of Top 3 (${rates[idx]} gf/mm)`);
  if (isUniqueExtreme(rates, idx, 'max')) out.push(`Steepest spring ramp of Top 3 (${rates[idx]} gf/mm)`);

  return out;
}

function buildSwitchSpecificFallbacks(sw: SwitchProfile): string[] {
  const ratings = getRatings(sw);
  const calc = computeMechanicalCalculus(sw);
  const intel = deriveSwitchIntelligence(sw);
  return [
    `${sw.topHousing} top / ${sw.bottomHousing} bottom with ${sw.stemMaterial} stem`,
    `${sw.actuationForce} gf actuation → ${sw.bottomOutForce} gf bottom-out (${calc.springRateGfPerMm} gf/mm)`,
    `${sw.preTravel.toFixed(1)} mm pre-travel / ${sw.totalTravel.toFixed(1)} mm total (${formatMountPinsLabel(sw)})`,
    `${sw.acousticSignature.fundamentalHz} Hz f₀ · ${sw.acousticSignature.decayMs} ms decay · ~${intel.estDba} dBA est.`,
    `${sw.factoryLubed ? 'Factory-lubed' : 'Dry stock'} · ${ratings.overall}/100 modeled overall`,
    `${sw.springSpec} spring · ${Math.round(sw.acousticSignature.thockBias * 100)}% thock bias`,
  ];
}

export function deduplicateTopThreeReasons(topThree: QuizMatch[]): QuizMatch[] {
  const usedAcrossCards = new Set<string>();

  return topThree.map((match, idx) => {
    const sw = match.switchProfile;
    const candidates = [
      ...buildDifferentiators(topThree, idx),
      ...match.reasons,
      ...buildSwitchSpecificFallbacks(sw),
    ];

    const picked: string[] = [];
    const seenInCard = new Set<string>();
    for (const line of candidates) {
      if (picked.length >= 3) break;
      const key = norm(line);
      if (!key || seenInCard.has(key) || usedAcrossCards.has(key)) continue;
      picked.push(line);
      seenInCard.add(key);
      usedAcrossCards.add(key);
    }

    return { ...match, reasons: picked };
  });
}

export function deduplicateRowReasons(matches: QuizMatch[], maxPerCard = 2): QuizMatch[] {
  const usedAcrossCards = new Set<string>();
  return matches.map((match) => {
    const sw = match.switchProfile;
    const candidates = [...match.reasons, ...buildSwitchSpecificFallbacks(sw)];
    const picked: string[] = [];
    const seenInCard = new Set<string>();
    for (const line of candidates) {
      if (picked.length >= maxPerCard) break;
      const key = norm(line);
      if (!key || seenInCard.has(key) || usedAcrossCards.has(key)) continue;
      picked.push(line);
      seenInCard.add(key);
      usedAcrossCards.add(key);
    }
    return { ...match, reasons: picked };
  });
}
