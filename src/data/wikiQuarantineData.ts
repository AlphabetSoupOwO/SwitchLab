export interface QuarantineStage {
  step: string;
  title: string;
  summary: string;
  details: string;
}

export interface QuarantineDealbreakerRow {
  reason: string;
  rule: string;
  effect: string;
}

export interface QuarantineAnomalyRuleRow {
  feature: string;
  trigger: string;
  points: string;
  note: string;
}

export interface QuarantineScaleFloor {
  feature: string;
  floor: string;
}

export const WIKI_QUARANTINE_STAGES: QuarantineStage[] = [
  {
    step: '01',
    title: 'Pool Calibration (MAD Baselines)',
    summary: 'Builds robust median + scaled-MAD baselines once per catalog snapshot.',
    details: 'Groups switches by class (min 6) and source origin (min 12) plus a global fallback. Each feature needs >=4 finite values; scale uses max(1.4826 × MAD, floor). Results cache in WeakMaps keyed by catalog and switch.',
  },
  {
    step: '02',
    title: 'Dealbreaker Gate (Instant 100)',
    summary: 'Short-circuits immediately on corrupt, unplayable, dead, clipped, or hissy audio.',
    details: 'Evaluates 8 ordered checks (explicit source flags, non-finite telemetry, bad URLs, silence, brickwall clipping, broadband hiss, signal errors, preset flags). First match assigns anomalyScore = 100 with zero soft-scoring.',
  },
  {
    step: '03',
    title: 'Hard Physics & Cross-Signal Z-Scores',
    summary: 'Combines deterministic physics rules with multi-feature MAD outlier scoring.',
    details: 'Runs 8 hard spec/telemetry rules for every switch, then runs a 10-feature MAD z-score pass for non-curated switches (z >= 4.0). Skips double-counting forceRatio or decay60Ms when a hard rule already fired.',
  },
  {
    step: '04',
    title: 'Threshold Gate & Non-Destructive Routing',
    summary: 'Flags severe records without deleting them, routing playback DSP-first.',
    details: 'Triggers on invertedPhysics, extremeForceRatio, score >= 60 (clamped at 100), or >=2 extreme signals (z >= 4.0) with score >= 45. Primary reason precedence: inverted-force-travel, extreme-force-ratio, then multi-signal-anomaly.',
  },
];

export const WIKI_DEALBREAKER_ROWS: QuarantineDealbreakerRow[] = [
  { reason: 'source-quarantine', rule: 'sw.sourceQuarantine or EXPLICIT_SOURCE_QUARANTINE[id]', effect: 'Score 100 · honors upstream/registry flag' },
  { reason: 'corrupt-audio', rule: "status='corrupt', NaN/Inf telemetry/FFT/env, sampleRate < 8k or > 192k Hz", effect: 'Score 100 · blocks malformed DSP buffers' },
  { reason: 'unplayable-audio', rule: "status='unplayable' or non-DSP URL fails https/http/data:audio/blob/relative check", effect: 'Score 100 · rejects whitespace/control chars & bad schemes' },
  { reason: 'dead-audio', rule: "status='dead', peakAmp < 0.004, decay60Ms <= 0, or all-zero env / fftBins32", effect: 'Score 100 · catches silent or empty captures' },
  { reason: 'severe-clipping', rule: 'clipRatio >= 0.05, or measured WAV/browser crestFactorDb <= 3.5 dB', effect: 'Score 100 · detects brickwall distortion' },
  { reason: 'severe-hiss', rule: 'snrDb < 6 dB, noiseFloorDb > -18 dB, or measured flatness >= 0.88 & HNR <= 3.0 dB', effect: 'Score 100 · rejects broadband noise floor failures' },
  { reason: 'signal-failure', rule: 'Non-empty audioHealth.error (or fallback sw.quarantineReason)', effect: 'Score 100 · preserves exact analyzer error detail' },
];

export const WIKI_ANOMALY_RULES_ROWS: QuarantineAnomalyRuleRow[] = [
  { feature: 'force', trigger: 'Non-finite or <= 0 g actuation / bottom-out', points: '80 pts (z = 10)', note: 'Sets invertedPhysics → auto-quarantine' },
  { feature: 'force-order', trigger: 'actuationForce > bottomOutForce + 3 g', points: '75 pts (z = 8)', note: 'Sets invertedPhysics → auto-quarantine' },
  { feature: 'travel-order', trigger: 'pre < 0, total <= 0.5, or pre >= total mm', points: '75 pts (z = 8)', note: 'Sets invertedPhysics → auto-quarantine' },
  { feature: 'spec-bounds', trigger: 'bottomOut < 18 or > 160 g; total < 1.0 or > 5.5 mm', points: '55 pts (z = 6)', note: 'Flags physically implausible specs' },
  { feature: 'force-ratio', trigger: '(linear & ratio >= 2.8x) or (delta >= 65 g & bottomOut >= 115 g)', points: '60 pts (z >= 4.5)', note: 'Sets extremeForceRatio → auto-quarantine' },
  { feature: 'rolloff-vs-centroid', trigger: 'spectralRolloffHz < spectralCentroidHz × 0.72', points: '50 pts (z = 6)', note: 'Impossible spectral energy order' },
  { feature: 'decay60', trigger: 'decay60Ms < 5 ms or > 500 ms', points: '45 pts (z = 6)', note: 'Suppresses duplicate decay60Ms z-score' },
  { feature: 'silent-noise', trigger: 'silent switch with HNR < 6 dB & flatness > 0.75', points: '40 pts (z = 5)', note: 'Contradicts dampened silent acoustics' },
  { feature: 'MAD z-score (10 feats)', trigger: 'Non-curated only · z = |x - median| / max(1.4826×MAD, floor) >= 4.0', points: 'min(30, round(14 + (z−4)×6))', note: 'Baseline order: class → source → global' },
];

export const WIKI_SCALE_FLOORS: QuarantineScaleFloor[] = [
  { feature: 'actuationForce', floor: '9 g' },
  { feature: 'bottomOutForce', floor: '12 g' },
  { feature: 'preTravel', floor: '0.4 mm' },
  { feature: 'totalTravel', floor: '0.4 mm' },
  { feature: 'forceRatio', floor: '0.28×' },
  { feature: 'spectralCentroidHz', floor: '650 Hz' },
  { feature: 'spectralRolloffHz', floor: '1000 Hz' },
  { feature: 'decay60Ms', floor: '25 ms' },
  { feature: 'crestFactorDb', floor: '4.0 dB' },
  { feature: 'harmonicToNoiseDb', floor: '3.8 dB' },
];

export const WIKI_QUARANTINE_OUTCOMES: string[] = [
  'Never quarantined: missing WAV/CSV/spec evidence, unverified tags, curated normal drift, or bright clicky recordings—DSP-only records remain first-class active switches.',
  'Repository & Picker: excluded from default browsing, facets, sorting, Home overview, Surprise, Random Mix, Blind Test, and Brackets. Typing a search query surfaces matching quarantined records sorted after active switches; "Include Quarantined" exposes the full pool.',
  'Compare Lab DSP-first override: excluded from default slots. If explicitly loaded into Same Source Compare, resolveSameSourceHierarchy switches all slots to SwitchLab Physical DSP (reason: quarantined-override) unless the user clicks to reject the DSP fallback.',
  'Audit & CLI verification: Quarantine Audit modal lists every flagged entry sorted by anomalyScore descending with reason filters and DSP audition. Developers can verify the active catalog deterministically via npm run audit:quarantine.',
];
