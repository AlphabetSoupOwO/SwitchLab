import { DEFAULT_MOD_RACK } from '../data/modPresets';
import type { ModRackState, SwitchProfile } from '../types/switch';
import { computeMechanicalCalculus } from './mechanicalMath';
import { computeDerivedRatings, estimateSwitchDba } from './switchProfiler';

export interface ModPrescription {
  id: string;
  priority: 'high' | 'medium' | 'optional';
  title: string;
  reason: string;
  impactLabel: string;
  modsPatch: Partial<ModRackState>;
}

export interface UseCaseScore {
  id: 'gaming' | 'typing' | 'office' | 'thock' | 'clack';
  label: string;
  score: number;
  note: string;
}

export interface SwitchIntelligence {
  estDba: number;
  roomVerdict: string;
  curveShapeLabel: string;
  linearityR2: number;
  isLongPole: boolean;
  isSpeedTrigger: boolean;
  fatigueClass: string;
  energyPer1000KeysJ: number;
  polymerVerdict: string;
  useCases: UseCaseScore[];
  prescriptions: ModPrescription[];
  confidencePct: number;
  evidenceSignals: string[];
  simpleVerdictLine: string;
}

const INTEL_CACHE = new WeakMap<SwitchProfile, SwitchIntelligence>();

export function deriveSwitchIntelligence(sw: SwitchProfile): SwitchIntelligence {
  const cached = INTEL_CACHE.get(sw);
  if (cached) return cached;

  const ratings = sw.ratings?.quietness !== undefined ? sw.ratings : computeDerivedRatings(sw);
  const mech = computeMechanicalCalculus(sw);
  const sig = sw.acousticSignature;
  const stem = sw.stemMaterial.toLowerCase();
  const top = sw.topHousing.toLowerCase();
  const bot = sw.bottomHousing.toLowerCase();

  const estDba = estimateSwitchDba(sw);
  const roomVerdict =
    estDba <= 44 ? 'Whisper / Mic-Safe' : estDba <= 53 ? 'Desk-Friendly' : estDba <= 60 ? 'Lively Solo Desk' : 'Loud / Private Room';

  const isLongPole = sw.totalTravel <= 3.65;
  const isSpeedTrigger = sw.preTravel <= 1.5;
  const curveShapeLabel =
    sw.type === 'clicky'
      ? (/box|bar|clickiez/.test(sw.name.toLowerCase()) ? 'Click-Bar Snap' : 'Click-Jacket Snap')
      : mech.tactileDropPct >= 20 ? 'Sharp P-Bump Tactile'
        : mech.tactileDropGf >= 6 ? 'Rounded D-Bump Tactile'
          : mech.preloadGf >= sw.bottomOutForce * 0.68 ? 'Slow-Curve / High Preload'
            : mech.springRateGfPerMm >= 12 ? 'Progressive Rate'
              : 'Linear Constant-Slope';

  const fatigueClass =
    sw.bottomOutForce <= 50 ? 'Feather-Touch' : sw.bottomOutForce <= 59 ? 'Low-Fatigue Marathon' : sw.bottomOutForce <= 67 ? 'Balanced Daily' : 'Firm / Intentional';
  const energyPer1000KeysJ = Number((mech.totalWorkMj).toFixed(2));

  const polymerVerdict =
    sw.type === 'silent'
      ? `${sw.stemMaterial} stem with integrated silicone dampeners absorbs bottom-out and top-out shock inside ${sw.bottomHousing}.`
      : /ly|uhmwpe|upe/.test(stem)
        ? `Ultra-low-friction ${sw.stemMaterial} stem reduces rail drag; paired with ${sw.topHousing} / ${sw.bottomHousing} for ${sig.fundamentalHz <= 220 ? 'creamy low-end glide' : 'clean, snappy articulation'}.`
        : /pok/.test(stem)
          ? `Hard ${sw.stemMaterial} stem creates a bright, dense impact against ${sw.bottomHousing} for clean mid-high projection.`
          : /nylon|ink|pa66/.test(bot)
            ? `${sw.stemMaterial} stem on ${sw.bottomHousing} dampens harsh treble peaks and concentrates energy around ${sig.fundamentalHz} Hz.`
            : `${sw.stemMaterial} / ${sw.topHousing} / ${sw.bottomHousing} pairing balances mid-range clarity (${sig.fundamentalHz} Hz) with crisp return.`;

  const rawUseCases: UseCaseScore[] = [
    { id: 'typing', label: 'All-Day Typing', score: ratings.comfort ?? 75, note: `${mech.totalWorkMj} mJ/key · ${fatigueClass}` },
    { id: 'gaming', label: 'Competitive Gaming', score: ratings.speed ?? 72, note: `${sw.preTravel.toFixed(1)}mm trigger · ${sw.actuationForce}g` },
    { id: 'office', label: 'Shared Office / Mic', score: ratings.quietness ?? 65, note: `~${estDba} dBA · ${roomVerdict}` },
    { id: 'thock', label: 'Deep Thock Build', score: ratings.warmth, note: `${sig.fundamentalHz} Hz f0 · ${Math.round(sig.thockBias * 100)}% thock bias` },
    { id: 'clack', label: 'Crisp Clack Build', score: ratings.crispness, note: `${sig.topOutHz} Hz top-out · ${isLongPole ? 'Long-pole' : 'Full travel'}` },
  ];
  const useCases = rawUseCases.sort((a, b) => b.score - a.score);

  const prescriptions: ModPrescription[] = [];
  if (!sw.factoryLubed && sig.scratchFactor >= 0.16 && sw.type !== 'clicky') {
    prescriptions.push({
      id: 'lube-rails',
      priority: 'high',
      title: sw.type === 'tactile' ? 'Light Rail Lube (Tribosys 3203)' : 'Hand-Lube Rails (Krytox 205g0)',
      reason: `Stock scratch index is ${Math.round(sig.scratchFactor * 100)}% with dry rails.`,
      impactLabel: '+Smoothness · Cuts high-freq scratch',
      modsPatch: { ...DEFAULT_MOD_RACK, bypassed: false, lube205g0: sw.type === 'tactile' ? 45 : 75, lubeCompound: sw.type === 'tactile' ? 'tribosys-3203' : 'krytox-205g0', plateMaterial: 'fr4', caseFoam: 55 },
    });
  }
  if (sig.pingFactor >= 0.16) {
    prescriptions.push({
      id: 'spring-oil',
      priority: 'high',
      title: 'Bag-Lube Springs (Krytox 105 Oil)',
      reason: `Detected ${Math.round(sig.pingFactor * 100)}% metallic spring resonance.`,
      impactLabel: '-Ring & Metallic Ping',
      modsPatch: { ...DEFAULT_MOD_RACK, bypassed: false, springOil: 'krytox-105', lube205g0: sw.factoryLubed ? 30 : 60, caseFoam: 65 },
    });
  }
  if (/poly|pc|acrylic/.test(top) || sig.fundamentalHz >= 250) {
    prescriptions.push({
      id: 'pe-warmth',
      priority: 'medium',
      title: 'PE Switch Pad + PC Plate + 2x Tape',
      reason: `Higher ${sig.fundamentalHz} Hz fundamental benefits from low-mid reinforcement.`,
      impactLabel: '+Marbly Warmth · Deeper Body',
      modsPatch: { ...DEFAULT_MOD_RACK, bypassed: false, peFoam: 75, tapeMod: 2, plateMaterial: 'polycarbonate', mountStyle: 'gasket', caseFoam: 70, keycapProfile: 'pbt-mt3' },
    });
  }
  if (prescriptions.length === 0) {
    prescriptions.push({
      id: 'clean-gasket',
      priority: 'optional',
      title: 'Gasket Mount + Tuned Stabilizers',
      reason: `Already ${sw.factoryLubed ? 'factory-lubed and clean' : 'well-balanced'} out of the box.`,
      impactLabel: 'Preserves stock character',
      modsPatch: { ...DEFAULT_MOD_RACK, bypassed: false, lube205g0: 25, caseFoam: 50, mountStyle: 'gasket', plateMaterial: 'fr4', stabTuning: 'tuned' },
    });
  }

  const isKnownPolymer = (val?: string) => Boolean(val && !/^(unspecified|unknown|n\/a|none|-)$/i.test(val.trim()));
  const evidenceSignals: string[] = [];
  let confidencePct = 52;
  if (sw.sourceOrigin === 'curated') { confidencePct += 8; evidenceSignals.push('Curated Ref'); }
  const telemetryKind = sw.acousticTelemetry?.sourceKind;
  if (sw.audioAnalyzed && sw.sourceOrigin !== 'imported' && telemetryKind === 'measured-wav') {
    confidencePct += 20;
    evidenceSignals.push('Measured Audio FFT');
  } else if (sw.audioAnalyzed && telemetryKind === 'measured-browser') {
    evidenceSignals.push('Browser-Analyzed Audio');
  }
  if (sw.scrapedMetadata?.csvSourceFormat === 'csv-measured') {
    confidencePct += 16;
    const csvPts = sw.scrapedMetadata.csvPointCount;
    evidenceSignals.push(csvPts && csvPts > 0 ? `Measured Force CSV (${csvPts} pts)` : 'Measured Force CSV');
  }
  if (sw.communityScore || sw.scrapedMetadata?.scorecardBreakdown?.length) { confidencePct += 10; evidenceSignals.push('Community Scorecard'); }
  if (isKnownPolymer(sw.stemMaterial) && isKnownPolymer(sw.bottomHousing)) { confidencePct += 5; evidenceSignals.push('Polymer Specs'); }
  if (evidenceSignals.length === 0) evidenceSignals.push('Parametric Physics Model');

  const simpleVerdictLine = `${useCases[0].label} standout · ${prescriptions[0].priority === 'optional' ? 'Ready out of the box' : `Tip: ${prescriptions[0].title}`}`;

  const intel: SwitchIntelligence = {
    estDba, roomVerdict, curveShapeLabel, linearityR2: mech.linearityR2, isLongPole, isSpeedTrigger,
    fatigueClass, energyPer1000KeysJ, polymerVerdict, useCases, prescriptions: prescriptions.slice(0, 3),
    confidencePct: Math.min(98, confidencePct), evidenceSignals, simpleVerdictLine,
  };
  INTEL_CACHE.set(sw, intel);
  return intel;
}
