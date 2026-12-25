import type { QuarantineReason, SwitchProfile, SwitchType } from '../types/switch';

export interface AnomalySignal {
  feature: string;
  zScore: number;
  points: number;
  detail: string;
}

export interface AnomalyScoreResult {
  score: number;
  rawScore: number;
  primaryReason: QuarantineReason | null;
  quarantined: boolean;
  signals: AnomalySignal[];
}

interface FeatureStats {
  median: number;
  scale: number;
}

type NumericFeature =
  | 'actuationForce'
  | 'bottomOutForce'
  | 'preTravel'
  | 'totalTravel'
  | 'forceRatio'
  | 'spectralCentroidHz'
  | 'spectralRolloffHz'
  | 'decay60Ms'
  | 'crestFactorDb'
  | 'harmonicToNoiseDb';

export interface AnomalyDistributions {
  global: Partial<Record<NumericFeature, FeatureStats>>;
  byClass: Partial<Record<SwitchType, Partial<Record<NumericFeature, FeatureStats>>>>;
  bySource: Record<string, Partial<Record<NumericFeature, FeatureStats>>>;
}

/** Realistic dispersion floors prevent false outliers when modeled entries cluster tightly. */
const SCALE_FLOORS: Record<NumericFeature, number> = {
  actuationForce: 9,
  bottomOutForce: 12,
  preTravel: 0.4,
  totalTravel: 0.4,
  forceRatio: 0.28,
  spectralCentroidHz: 650,
  spectralRolloffHz: 1000,
  decay60Ms: 25,
  crestFactorDb: 4.0,
  harmonicToNoiseDb: 3.8,
};

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function buildFeatureStats(values: number[], floor: number): FeatureStats | undefined {
  if (values.length < 4) return undefined;
  const med = median(values);
  const devs = values.map((v) => Math.abs(v - med));
  const madScaled = median(devs) * 1.4826;
  return { median: med, scale: Math.max(madScaled, floor) };
}

function readFeature(sw: SwitchProfile, key: NumericFeature): number | null {
  switch (key) {
    case 'actuationForce': return Number.isFinite(sw.actuationForce) ? sw.actuationForce : null;
    case 'bottomOutForce': return Number.isFinite(sw.bottomOutForce) ? sw.bottomOutForce : null;
    case 'preTravel': return Number.isFinite(sw.preTravel) ? sw.preTravel : null;
    case 'totalTravel': return Number.isFinite(sw.totalTravel) ? sw.totalTravel : null;
    case 'forceRatio':
      return Number.isFinite(sw.actuationForce) && sw.actuationForce > 0 && Number.isFinite(sw.bottomOutForce)
        ? sw.bottomOutForce / sw.actuationForce
        : null;
    case 'spectralCentroidHz': return sw.acousticTelemetry ? sw.acousticTelemetry.spectralCentroidHz : null;
    case 'spectralRolloffHz': return sw.acousticTelemetry ? sw.acousticTelemetry.spectralRolloffHz : null;
    case 'decay60Ms': return sw.acousticTelemetry ? sw.acousticTelemetry.decay60Ms : null;
    case 'crestFactorDb': return sw.acousticTelemetry ? sw.acousticTelemetry.crestFactorDb : null;
    case 'harmonicToNoiseDb': return sw.acousticTelemetry ? sw.acousticTelemetry.harmonicToNoiseDb : null;
  }
}

const ALL_FEATURES: NumericFeature[] = [
  'actuationForce', 'bottomOutForce', 'preTravel', 'totalTravel', 'forceRatio',
  'spectralCentroidHz', 'spectralRolloffHz', 'decay60Ms', 'crestFactorDb', 'harmonicToNoiseDb',
];

function computeGroupStats(list: SwitchProfile[]): Partial<Record<NumericFeature, FeatureStats>> {
  const out: Partial<Record<NumericFeature, FeatureStats>> = {};
  for (const feat of ALL_FEATURES) {
    const vals: number[] = [];
    for (let i = 0; i < list.length; i++) {
      const v = readFeature(list[i], feat);
      if (v !== null && Number.isFinite(v)) vals.push(v);
    }
    const stats = buildFeatureStats(vals, SCALE_FLOORS[feat]);
    if (stats) out[feat] = stats;
  }
  return out;
}

export function buildAnomalyDistributions(switches: SwitchProfile[]): AnomalyDistributions {
  const byClassMap = new Map<SwitchType, SwitchProfile[]>();
  const bySourceMap = new Map<string, SwitchProfile[]>();
  for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    const cls = byClassMap.get(sw.type);
    if (cls) cls.push(sw); else byClassMap.set(sw.type, [sw]);
    const src = bySourceMap.get(sw.sourceOrigin);
    if (src) src.push(sw); else bySourceMap.set(sw.sourceOrigin, [sw]);
  }
  const byClass: AnomalyDistributions['byClass'] = {};
  for (const [type, list] of byClassMap.entries()) {
    if (list.length >= 6) byClass[type] = computeGroupStats(list);
  }
  const bySource: AnomalyDistributions['bySource'] = {};
  for (const [origin, list] of bySourceMap.entries()) {
    if (list.length >= 12) bySource[origin] = computeGroupStats(list);
  }
  return { global: computeGroupStats(switches), byClass, bySource };
}

function getBaseline(dist: AnomalyDistributions, sw: SwitchProfile, feat: NumericFeature): FeatureStats | undefined {
  return dist.byClass[sw.type]?.[feat] ?? dist.bySource[sw.sourceOrigin]?.[feat] ?? dist.global[feat];
}

export function scoreSwitchAnomaly(sw: SwitchProfile, dist?: AnomalyDistributions): AnomalyScoreResult {
  const signals: AnomalySignal[] = [];
  let invertedPhysics = false;
  let extremeForceRatio = false;

  if (!Number.isFinite(sw.actuationForce) || !Number.isFinite(sw.bottomOutForce) || sw.actuationForce <= 0 || sw.bottomOutForce <= 0) {
    invertedPhysics = true;
    signals.push({ feature: 'force', zScore: 10, points: 80, detail: `Invalid force (${sw.actuationForce}g / ${sw.bottomOutForce}g).` });
  } else if (sw.actuationForce > sw.bottomOutForce + 3) {
    invertedPhysics = true;
    signals.push({ feature: 'force-order', zScore: 8, points: 75, detail: `Actuation (${sw.actuationForce}g) exceeds bottom-out (${sw.bottomOutForce}g).` });
  }

  if (!Number.isFinite(sw.preTravel) || !Number.isFinite(sw.totalTravel) || sw.preTravel < 0 || sw.totalTravel <= 0.5 || sw.preTravel >= sw.totalTravel) {
    invertedPhysics = true;
    signals.push({ feature: 'travel-order', zScore: 8, points: 75, detail: `Invalid travel (${sw.preTravel}mm pre >= ${sw.totalTravel}mm total).` });
  }

  if (sw.bottomOutForce > 160 || sw.bottomOutForce < 18 || sw.totalTravel > 5.5 || sw.totalTravel < 1.0) {
    signals.push({ feature: 'spec-bounds', zScore: 6, points: 55, detail: `Extreme physical bounds (${sw.bottomOutForce}g, ${sw.totalTravel}mm).` });
  }

  const ratio = sw.actuationForce > 0 ? sw.bottomOutForce / sw.actuationForce : 0;
  const forceDelta = sw.bottomOutForce - sw.actuationForce;
  if ((sw.type === 'linear' && ratio >= 2.8) || (forceDelta >= 65 && sw.bottomOutForce >= 115)) {
    extremeForceRatio = true;
    const ratioBase = dist && sw.sourceOrigin !== 'curated' ? getBaseline(dist, sw, 'forceRatio') : undefined;
    const ratioZ = ratioBase ? Math.abs(ratio - ratioBase.median) / ratioBase.scale : 0;
    const zNote = ratioBase && ratioZ >= 4.0 ? `; class med ${Number(ratioBase.median.toFixed(2))}x, z=${ratioZ.toFixed(1)}` : '';
    signals.push({
      feature: 'force-ratio',
      zScore: Number(Math.max(4.5, ratio * 1.4, ratioZ).toFixed(2)),
      points: 60,
      detail: `Abnormal force spike (${sw.actuationForce}g -> ${sw.bottomOutForce}g, ${ratio.toFixed(2)}x${zNote}).`,
    });
  }

  let hasDecayHardRule = false;
  const t = sw.acousticTelemetry;
  if (t) {
    if (t.spectralRolloffHz < t.spectralCentroidHz * 0.72) {
      signals.push({ feature: 'rolloff-vs-centroid', zScore: 6, points: 50, detail: `Rolloff (${t.spectralRolloffHz}Hz) below centroid (${t.spectralCentroidHz}Hz).` });
    }
    if (t.decay60Ms > 500 || t.decay60Ms < 5) {
      hasDecayHardRule = true;
      signals.push({ feature: 'decay60', zScore: 6, points: 45, detail: `Extreme RT60 decay (${t.decay60Ms}ms).` });
    }
    if (sw.type === 'silent' && t.harmonicToNoiseDb < 6 && t.spectralFlatness > 0.75) {
      signals.push({ feature: 'silent-noise', zScore: 5, points: 40, detail: `Silent switch has broadband noise (HNR ${t.harmonicToNoiseDb}dB).` });
    }
  }

  if (dist && sw.sourceOrigin !== 'curated') {
    const hasForceOrder = signals.some((s) => s.feature === 'force-order' || s.feature === 'force');
    for (const feat of ALL_FEATURES) {
      if (feat === 'forceRatio' && (extremeForceRatio || hasForceOrder)) continue;
      if (feat === 'decay60Ms' && hasDecayHardRule) continue;
      const val = readFeature(sw, feat);
      const base = getBaseline(dist, sw, feat);
      if (val === null || !base) continue;
      const z = Math.abs(val - base.median) / base.scale;
      if (z >= 4.0) {
        const pts = Math.min(30, Math.round(14 + (z - 4.0) * 6));
        signals.push({
          feature: feat,
          zScore: Number(z.toFixed(2)),
          points: pts,
          detail: `${feat}=${typeof val === 'number' ? Number(val.toFixed(2)) : val} vs class med ${Number(base.median.toFixed(2))} (z=${z.toFixed(1)}).`,
        });
      }
    }
  }

  const rawScore = signals.reduce((sum, s) => sum + s.points, 0);
  const score = Math.min(100, rawScore);
  const extremeCount = signals.filter((s) => s.zScore >= 4.0).length;
  const quarantined = invertedPhysics || extremeForceRatio || score >= 60 || (extremeCount >= 2 && score >= 45);
  const primaryReason: QuarantineReason | null = !quarantined
    ? null
    : invertedPhysics
      ? 'inverted-force-travel'
      : extremeForceRatio
        ? 'extreme-force-ratio'
        : 'multi-signal-anomaly';
  return { score, rawScore, primaryReason, quarantined, signals };
}
