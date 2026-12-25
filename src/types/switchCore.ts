export type SwitchType = 'linear' | 'tactile' | 'clicky' | 'silent';

export type SoundProfile = 'thock' | 'clack' | 'marbly' | 'creamy' | 'crisp' | 'muted';

export type PlateMaterial = 'polycarbonate' | 'fr4' | 'aluminum' | 'brass' | 'pom' | 'carbon-fiber' | 'pp';

export type KeycapProfile = 'pbt-cherry' | 'abs-cherry' | 'abs-sa' | 'pom-oem' | 'pbt-mt3';

export type ComplexityLevel = 'simple' | 'standard' | 'pro' | 'advanced';

export type MountStyle = 'gasket' | 'top' | 'tray' | 'o-ring';

export type StabTuning = 'rattle' | 'factory' | 'tuned';

export type LubeCompound = 'krytox-205g0' | 'tribosys-3203' | 'tribosys-3204' | 'krytox-mix-70-30' | 'christo-111' | 'loob-3g';
export type SpringOilVariant = 'none' | 'krytox-105' | 'krytox-106' | 'super-lube' | 'tx-oil';
export type FilmVariant = 'deskeys-poron-03' | 'tx-pc-015' | 'tx-clear-0125' | 'kelowna-eva-03' | 'htv-pc-dual';
export type FoamVariant = 'pe-sheet-05' | 'ixpe-05' | 'poron-le20-03' | 'eva-pad-05' | 'pc-pad';
export type CaseDampenerVariant = 'poron-le20' | 'silicone-20a' | 'polyfil' | 'kilmat-butyl' | 'sorbothane-50';
export type TapeVariant = 'blue-2090' | 'green-233' | 'tesa-cloth' | 'kapton-poly';
export type SpringArchitecture = 'stock-14mm' | 'tx-long-16mm' | 'sprit-prog' | 'dual-stage-18mm' | 'triple-stage-22mm';
export type StabModDetail = 'stock-wire' | 'xht-bdz-205g0' | 'holee-bandaid' | 'plumbers-ptfe' | 'dielectric-krytox';

export type BaselineId =
  | 'none'
  | 'laptop'
  | 'membrane'
  | 'linear-gaming'
  | 'tactile-mech'
  | 'clicky-gaming'
  | 'silent-switches'
  | 'low-profile';

export interface ForceCurvePoint {
  mm: number;
  gf: number;
}

export interface AcousticSignature {
  fundamentalHz: number;
  clickHz: number;
  bottomOutHz: number;
  topOutHz: number;
  decayMs: number;
  scratchFactor: number;
  pingFactor: number;
  clickPresence: number;
  thockBias: number;
}

export interface AcousticTelemetry {
  sourceKind: 'measured-wav' | 'measured-browser' | 'dsp-modeled';
  sampleRateHz: number;
  spectralCentroidHz: number;
  spectralRolloffHz: number;
  spectralFlatness: number;
  zeroCrossingRateHz: number;
  crestFactorDb: number;
  attackTimeMs: number;
  decay60Ms: number;
  harmonicToNoiseDb: number;
  bandEnergyPct: { subBass: number; body: number; presence: number; air: number };
  harmonicPeaksHz: number[];
  fftBins32: number[];
  waveformEnvelope: number[];
}

export interface ScrapedRepoRecord {
  sourceId: string;
  sourceName: string;
  repoUrl: string;
  filePath?: string;
  scrapedAt: string;
}

export interface ScorecardEntry {
  metric: string;
  value: number;
  max?: number;
}

export interface AudioPackAssetInfo {
  packName: string;
  totalFiles: number;
  sampleFilenames: string[];
  configKeysCount?: number;
  formatSummary: string;
}

export interface ScrapedSourceMetadata {
  sourceRepos: ScrapedRepoRecord[];
  scorecardBreakdown?: ScorecardEntry[];
  rawSpecFields?: Record<string, string | number | boolean>;
  csvPointCount?: number;
  csvSourceFormat?: 'csv-measured' | 'parametric-model';
  audioPackAssets?: AudioPackAssetInfo;
}

export interface ProviderSample {
  providerId: string;
  providerName: string;
  micSetup: string;
  boardContext: string;
  audioUrl?: string;
  upAudioUrl?: string;
  sourceUrl: string;
  scrapedAt: string;
  isVerifiedLive?: boolean;
}

export interface SwitchVisualColors {
  stem: string;
  topHousing: string;
  bottomHousing: string;
  housingOpacity: number;
}

export interface SwitchDerivedRatings {
  overall: number;
  smoothness: number;
  warmth: number;
  crispness: number;
  control: number;
  quietness?: number;
  speed?: number;
  comfort?: number;
  stockReadiness?: number;
  tierGrade?: 'S' | 'A+' | 'A' | 'B+' | 'B' | 'C';
  source: 'audio-waveform' | 'force-curve' | 'scorecard' | 'spec-model';
  basisNote: string;
}

export interface MergedVariantSpecs {
  mountPins: Array<'3-pin' | '5-pin'>;
  factoryLubedOptions: boolean[];
  springSpecs?: string[];
  forcePairs?: string[];
  travelPairs?: string[];
  polymers?: {
    stems: string[];
    tops: string[];
    bottoms: string[];
  };
  recordingNotes?: string[];
  variantLabels?: string[];
}

export type QuarantineReason =
  | 'source-quarantine'
  | 'corrupt-audio'
  | 'unplayable-audio'
  | 'dead-audio'
  | 'severe-clipping'
  | 'severe-hiss'
  | 'signal-failure'
  | 'inverted-force-travel'
  | 'extreme-force-ratio'
  | 'multi-signal-anomaly';

export interface SwitchAudioHealth {
  status?: 'ok' | 'corrupt' | 'unplayable' | 'dead';
  /** Fraction of PCM samples at or above clipping threshold (|s| >= 0.995). */
  clipRatio?: number;
  /** Estimated background/tail noise floor in dBFS. */
  noiseFloorDb?: number;
  /** Signal-to-noise ratio in dB. */
  snrDb?: number;
  /** Peak absolute PCM amplitude (0-1+). */
  peakAmp?: number;
  /** Explicit decoder or signal analysis failure detail. */
  error?: string;
}

export interface SwitchProfile {
  id: string;
  name: string;
  brand: string;
  type: SwitchType;
  actuationForce: number;
  bottomOutForce: number;
  preTravel: number;
  totalTravel: number;
  stemMaterial: string;
  topHousing: string;
  bottomHousing: string;
  springSpec: string;
  factoryLubed: boolean;
  mountPins: '3-pin' | '5-pin';
  mergedVariants?: MergedVariantSpecs;
  soundProfile: SoundProfile;
  description: string;
  colors: SwitchVisualColors;
  forceCurve: ForceCurvePoint[];
  acousticSignature: AcousticSignature;
  providers: ProviderSample[];
  sourceOrigin:
    | 'curated'
    | 'scraped-theremingoat'
    | 'scraped-switchdb'
    | 'scraped-mechvibes'
    | 'scraped-switchesdb'
    | 'scraped-keyboardbuilder'
    | 'scraped-monkeysounds'
    | 'scraped-klinkmac'
    | 'scraped-mechsim'
    | 'scraped-wayclick'
    | 'imported';
  pricePerSwitchUsd?: number;
  communityScore?: number;
  ratings?: SwitchDerivedRatings;
  audioAnalyzed?: boolean;
  acousticTelemetry?: AcousticTelemetry;
  scrapedMetadata?: ScrapedSourceMetadata;
  /** Explicit upstream/source dealbreaker quarantine entry (true or note string). */
  sourceQuarantine?: boolean | string;
  /** Optional explicit quarantine reason classification. */
  quarantineReason?: QuarantineReason;
  /** Optional audio/signal health diagnostics for dealbreaker checks. */
  audioHealth?: SwitchAudioHealth;
}
