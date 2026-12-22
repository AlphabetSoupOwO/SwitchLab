import type { SwitchProfile } from '../types/switch';
import { computeMechanicalCalculus } from './mechanicalMath.ts';
import type { SwitchIntelligence } from './switchIntelligence.ts';
import type { SwitchQuickSummary } from './switchSummary.ts';

export interface CompareSlotCopyMeta {
  catalogLabel?: string;
  modsActive?: boolean;
}

export interface CompareSlotCopy {
  cardLine: string;
  fullNotes: string;
  fullMaterials: string;
  caveats: string[];
  tooltipText: string;
}

const TEMPLATE_DESC_RE =
  /^(Feather-light|Nimble light-weight|Balanced mid-weight|Firm, cushioned)\s+.+\(\d+g\/\d+g\)\s+with\b/i;

const BOILERPLATE_STRIP_RES = [
  /\s*Raw community score\s+\d+\/100\s*\(uncalibrated\)\.?/gi,
  /\s*Benchmark index\s+\d+\/100\.?/gi,
  /\s*Analyzed\s+\d+ms\s+decay\s+from\s+(?:scraped\s+)?single-rig\s+(?:WAV|audio)\.?/gi,
  /,?\s*and\s+clean\s+stock\s+glide\b/gi,
  /\s*\bclean\s+stock\s+glide\b/gi,
  /\s*Best for:[^.]*\.?/gi,
  /\s*\(\d+g\/\d+g\)/gi,
];

function isKnownMaterial(value?: string): boolean {
  return Boolean(value && !/^(unspecified|unknown|n\/a|none|-)$/i.test(value.trim()));
}

function humanizeMaterial(value: string): string {
  return value
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\bPolycarbonate\b/gi, 'PC')
    .replace(/\bStandard Nylon\b/gi, 'Nylon')
    .replace(/\bProprietary Nylon Blend\b/gi, 'Nylon blend')
    .replace(/\s+/g, ' ');
}

function formatShortMaterials(sw: SwitchProfile): string | null {
  const stem = isKnownMaterial(sw.stemMaterial) ? humanizeMaterial(sw.stemMaterial) : '';
  const top = isKnownMaterial(sw.topHousing) ? humanizeMaterial(sw.topHousing) : '';
  const bot = isKnownMaterial(sw.bottomHousing) ? humanizeMaterial(sw.bottomHousing) : '';
  const housing =
    top && bot
      ? top.toLowerCase() === bot.toLowerCase()
        ? `All-${bot}`
        : `${top}/${bot}`
      : bot || top;
  if (stem && housing) return `${stem} on ${housing}`;
  if (housing) return `${housing} shell`;
  if (stem) return `${stem} stem`;
  return null;
}

function formatFullMaterials(sw: SwitchProfile): string {
  const stem = isKnownMaterial(sw.stemMaterial) ? sw.stemMaterial.trim() : 'Unspecified stem';
  const top = isKnownMaterial(sw.topHousing) ? sw.topHousing.trim() : 'Unspecified top';
  const bot = isKnownMaterial(sw.bottomHousing) ? sw.bottomHousing.trim() : 'Unspecified bottom';
  const housing = top.toLowerCase() === bot.toLowerCase() ? `All-${bot}` : `${top} top / ${bot} bottom`;
  return `${stem} stem · ${housing}`;
}

function stripBoilerplate(text: string): string {
  let out = text;
  for (const re of BOILERPLATE_STRIP_RES) out = out.replace(re, '');
  return out
    .replace(/\s+,/g, ',')
    .replace(/,\s*\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function capWords(text: string, maxWords = 15): string {
  const cleaned = text.trim();
  const words = cleaned.split(/\s+/);
  if (words.length <= maxWords) return cleaned;
  const sliced = words.slice(0, maxWords).join(' ').replace(/[,;:\-–—]+$/, '');
  return cleaned.endsWith('.') && !sliced.endsWith('.') ? `${sliced}…` : `${sliced}…`;
}

function buildDifferentiatingLine(sw: SwitchProfile, intel: SwitchIntelligence): string {
  const sig = sw.acousticSignature;
  const mech = computeMechanicalCalculus(sw);
  const nameLow = (sw.name || '').toLowerCase();
  const isHe = /\bhe\b|magnetic|hall[- ]?effect|lekker/.test(nameLow);
  const isClickBar = /box|bar|clickiez/.test(nameLow);
  const parts: string[] = [];

  if (isHe) {
    parts.push(`Contactless magnetic feel with ${sig.fundamentalHz} Hz fundamental`);
  } else if (sw.type === 'clicky') {
    parts.push(`${isClickBar ? 'Dual click-bar snap' : 'Click-jacket snap'} peaking at ${sig.clickHz} Hz`);
  } else if (sw.type === 'tactile') {
    const bump = mech.tactileDropPct >= 20 ? 'Sharp P-bump peak' : 'Rounded D-bump peak';
    parts.push(
      mech.tactileDropPct >= 10
        ? `${bump} (${mech.tactileDropPct}% drop), ${sig.bottomOutHz} Hz floor`
        : `${bump} into ${sig.bottomOutHz} Hz bottom-out`
    );
  } else if (sw.type === 'silent') {
    parts.push(`Dampened soft bottom-out around ${sig.bottomOutHz} Hz`);
  } else {
    const slope =
      mech.preloadGf >= sw.bottomOutForce * 0.68
        ? 'High-preload linear'
        : mech.springRateGfPerMm >= 12
          ? 'Progressive-ramp linear'
          : sig.decayMs <= 36
            ? `Tight ${sig.decayMs}ms bottom-out`
            : sig.topOutHz >= 2100
              ? `Bright ${sig.topOutHz} Hz top-out`
              : `${sig.fundamentalHz} Hz core, ${sig.bottomOutHz} Hz floor`;
    parts.push(slope);
  }

  const quirks: string[] = [];
  if (intel.isLongPole) quirks.push('long-pole stem');
  if (intel.isSpeedTrigger) quirks.push('early speed trigger');
  if (sw.totalTravel >= 4.15) quirks.push('deep return');
  const mat = formatShortMaterials(sw);
  if (mat) quirks.push(mat);

  if (sw.factoryLubed && !isHe) quirks.push('factory-lubed');
  else if (!sw.factoryLubed && sig.scratchFactor >= 0.25) quirks.push('dry textured rails');
  else if (sig.pingFactor >= 0.22) quirks.push('mild spring ping');
  else if (sw.type === 'silent' && sig.decayMs <= 26) quirks.push(`short ${sig.decayMs}ms decay`);

  const sentence = quirks.length > 0 ? `${parts[0]}; ${quirks.slice(0, 2).join(', ')}.` : `${parts[0]}.`;
  return capWords(sentence, 15);
}

const COPY_CACHE = new WeakMap<SwitchProfile, CompareSlotCopy>();

export function buildCompareSlotCopy(
  sw: SwitchProfile,
  quick: SwitchQuickSummary,
  intel: SwitchIntelligence,
  meta?: CompareSlotCopyMeta
): CompareSlotCopy {
  let base = COPY_CACHE.get(sw);
  if (!base) {
    const fullNotes = quick.shortDesc.trim();
    const isTemplate = TEMPLATE_DESC_RE.test(fullNotes);
    const strippedCurated = !isTemplate ? stripBoilerplate(fullNotes) : '';
    const cardLine =
      strippedCurated.length >= 16 ? capWords(strippedCurated, 15) : buildDifferentiatingLine(sw, intel);

    const fullMaterials = formatFullMaterials(sw);
    const caveats: string[] = [];
    if (sw.communityScore) {
      caveats.push(`Raw community score ${sw.communityScore}/100 (uncalibrated across reviewers).`);
    }
    if (sw.audioAnalyzed) {
      caveats.push(`Analyzed ${sw.acousticSignature.decayMs}ms decay from scraped single-rig audio.`);
    }
    caveats.push(`Loudness (~${intel.estDba} dBA) is modeled, not SPL-meter measured.`);

    const tooltipText = [
      fullNotes,
      `Materials: ${fullMaterials}`,
      `Best for: ${quick.bestFor}`,
      ...caveats,
    ].join('\n');

    base = { cardLine, fullNotes, fullMaterials, caveats, tooltipText };
    COPY_CACHE.set(sw, base);
  }

  if (!meta?.catalogLabel && !meta?.modsActive) return base;

  const extraLines: string[] = [];
  if (meta.catalogLabel) extraLines.push(`Catalog: ${meta.catalogLabel}`);
  if (meta.modsActive) extraLines.push('Mod Sim: Active mods simulated via real-time RBJ biquad DSP.');
  return {
    ...base,
    tooltipText: [...extraLines, base.tooltipText].join('\n'),
  };
}
