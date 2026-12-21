export interface PipelineStage {
  step: string;
  title: string;
  summary: string;
  details: string;
}

export interface SourceAuthorityRow {
  source: string;
  baseWeight: string;
  bonusRule: string;
  provides: string;
}

export interface PhysicsMetricRow {
  metric: string;
  formula: string;
  meaning: string;
}

export interface AudioDspRow {
  stage: string;
  windowOrRange: string;
  howItWorks: string;
}

export const WIKI_PIPELINE_STAGES: PipelineStage[] = [
  {
    step: '01',
    title: 'Multi-Source Ingestion',
    summary: '4 default + 6 extended public repositories fetched under strict HTTPS allowlists.',
    details: 'Pulls ThereminGoat scorecards & force CSVs, SwitchDB TypeScript specs, Mechvibes, SwitchesDB CSVs, Keyboard Builder, MonkeySounds, KlinkMac dual-stroke WAVs, MechSim, and Wayclick packs.',
  },
  {
    step: '02',
    title: 'Priority Merging',
    summary: 'Combines complementary records without overwriting stronger empirical evidence.',
    details: 'Curated references stay locked as anchors. For scraped switches, measured CSV curves override spec-estimated mechanics; SwitchDB supplies exact polymers & pin counts; analyzed WAV audio overrides estimated acoustics.',
  },
  {
    step: '03',
    title: 'Curve & Signal Analysis',
    summary: 'Extracts physical constants from raw CSVs and spectral metrics from WAV audio.',
    details: 'Splits downstroke vs. upstroke, trims load-cell crush spikes, computes tactile bump peak-to-valley drops, runs Hann-windowed FFTs, and calculates scratch, ping, decay, and band energy.',
  },
  {
    step: '04',
    title: 'Ratings, Tiers & Predictions',
    summary: 'Scores 8 axes, assigns S–C grades, predicts dBA, cost tiers, mods & peer percentiles.',
    details: 'Normalizes community scorecards onto the 100-pt studio scale, flags fatigue and curve shapes, ranks best-use scenarios, and generates tailored mod prescriptions.',
  },
  {
    step: '05',
    title: 'Deduplication & Best-Source Selection',
    summary: 'Collapses cross-scraper clones and keeps one canonical card with merged assets.',
    details: 'Normalizes naming aliases, ranks duplicate candidates by scraper authority + measured completeness, inherits missing audio, CSVs, scorecards, and polymers from culled entries, and caches a redirect map.',
  },
];

export const WIKI_SOURCE_AUTHORITY_ROWS: SourceAuthorityRow[] = [
  { source: 'Curated Ref', baseWeight: '14 (+36)', bonusRule: 'Always pinned as anchor (merges provider URLs, repos & raw fields)', provides: 'Curated baseline switches, parametric curves & reference tuning' },
  { source: 'Imported Pack', baseWeight: '12 (+32)', bonusRule: 'Isolated canonical key (imported|<id>) — never merged with catalog', provides: 'User-imported custom sound packs' },
  { source: 'ThereminGoat CSV', baseWeight: '9', bonusRule: '+12 repo · +35–42 if >=6 CSV pts (34 + floor(pts/4), cap +8)', provides: 'Measured force-displacement curves' },
  { source: 'ThereminGoat Score', baseWeight: '9', bonusRule: '+9 repo · +18 scorecard bonus', provides: 'Push feel, wobble, sound & composite scorecards' },
  { source: 'SwitchesDB CSV', baseWeight: '8', bonusRule: '+12 repo · +35–42 if >=6 CSV pts (34 + floor(pts/4), cap +8)', provides: 'Normalized BluePylons / HaaTa / TG CSV curves' },
  { source: 'SwitchDB Specs', baseWeight: '8', bonusRule: '+5 repo if stem known · +10 full polymers (-6 if <2 known)', provides: 'Exact stem, top & bottom housing polymers, pins' },
  { source: 'Keyboard Builder', baseWeight: '6', bonusRule: 'Variant coverage', provides: 'MX, Choc, BOX, Optical & Hall-Effect variants' },
  { source: 'KlinkMac / MonkeySounds', baseWeight: '5.5 / 5', bonusRule: '+8 repo · +18 dual-stroke / +14 WAV · +20 FFT', provides: 'Clean WAV recordings (dual press/release on KlinkMac)' },
  { source: 'Mechvibes / MechSim / Wayclick', baseWeight: '4.5 / 3.5 / 3', bonusRule: '+8 repo · +14–18 audio · +20 FFT', provides: 'Community keystroke sound packs (filtered)' },
];

export const WIKI_DEDUPE_RULES: string[] = [
  'Canonical keys strip noise tags like "(3-pin)", "(5-pin)", "keycaps", "full travel", "remeasured", and trailing "- ABS / PBT". Imported packs use isolated keys (imported|<id>) so they are never merged with catalog switches.',
  'Brand & alias normalization folds Kaihua→Kailh, NK→NovelKeys, CherryMX→Cherry MX, Telios→Tealios, Holy Pandas→Holy Panda, and JWK Alpaca→Alpaca v2.',
  'Curated entries always beat non-curated clones. Among non-curated records, full polymer specs (+10; -6 if <2 known), measured CSV curves (+35 to +42 when >=6 pts), dual-stroke audio (+18), analyzed WAVs (+20), and scorecards (+18) lift the winner; clean names earn +6 while noise naming deducts -8. Ties break deterministically by switch ID.',
  'Non-conflicting provider audio URLs, sourceRepos, rawSpecFields, and audioPackAssets merge onto all winners. Non-curated winners also inherit highest-resolution CSV, WAV telemetry, richest scorecard, and per-part polymers before recomputing ratings & descriptions; curated winners keep their curated specs, curve, ratings, and description.',
  'Advanced Mode also runs a token Jaccard near-duplicate audit: >=62% similarity per switch and >=72% across the catalog (ignoring generic words like "switch", "pin", "abs", "pbt").',
];

export const WIKI_PHYSICS_METRICS: PhysicsMetricRow[] = [
  { metric: 'Downstroke Cleaning & Crush Trim', formula: 'Turnaround >= 1.8 mm · pop (mm >= 2.3, >=6 pts) if gf > 102 (+>=18) or jump >=24 & slope >=75 gf/mm (dx >= 0.03)', meaning: 'Separates real pressing data from return stroke and trims load-cell spikes slamming into the bottom housing.' },
  { metric: 'Tactile Bump Detection', formula: 'max(localPeak - subsequentLocalMin) in 0.15 mm to 78% travel', meaning: 'Finds true bump peak, valley (stops at 92% travel or >peak+6 gf), drop (gf/%), and span (>=0.2 mm). >=20% drop = P-bump; 6–19% = D-bump.' },
  { metric: 'Landmark Downsampling', formula: '<= 20 points keeping start, end, bump peak & valley', meaning: 'Keeps CSV curves lightweight for instant charts without flattening tactile or click-bar peaks.' },
  { metric: 'Hysteresis (CSV)', formula: 'Mean max(0, downGf - upGf) across matched mm (+-0.15 mm)', meaning: 'Measures mechanical friction & return energy loss between downstroke and upstroke (0.4 mm to max - 0.3 mm, >=3 matches).' },
  { metric: 'Spring Rate (k) & Linearity R²', formula: 'Shared OLS slope (1–35 gf/mm) & R² (prefers active tail >=4 pts; rawR2 >=0.65 fallback; 0.98 if <4 pts)', meaning: 'Both CSV parsing and client calculus exclude terminal bottom-out housing-stop upticks (>=8 gf jump > 2.1× prior delta, e.g. 3.75→4.00 mm) from k and R².' },
  { metric: 'Actuation & Total Work', formula: 'Trapezoidal integral sum((gf1+gf2)/2 * dx) * 0.00980665 mJ (dx >= 0.05 mm)', meaning: 'Mechanical energy to actuate (+0.08 mm step tolerance) or bottom out one key (1 mJ/key = 1 Joule per 1,000 keystrokes).' },
  { metric: 'Snapback & Impact Energy', formula: 'snap = (preload/bottom)*75 + k*2.2 · v = 0.20 + (total-pre)*0.042 - (bottom-55)*0.0012 · KE = 0.5*0.0014*v²*1000', meaning: 'Estimates return snappiness (clamped 35–99), impact velocity (clamped 0.14–0.36 m/s), and kinetic collision energy (mJ).' },
];

export const WIKI_AUDIO_DSP_ROWS: AudioDspRow[] = [
  { stage: 'Peak Align & FFT', windowOrRange: '2048-pt Hann FFT · 4 ms pre-peak', howItWorks: 'Normalizes samples to peak amplitude, extracts frequency bins across low (75–420 Hz), mid (380–1650 Hz), upper (800–4800 Hz), and high (1800–6800 Hz) bands.' },
  { stage: 'Acoustic Signature', windowOrRange: 'f0: 95–410 Hz · Click: 1.2–6.2 kHz', howItWorks: 'Maps peaks/centroids with clamps: bottomOutHz (260–1550 Hz), topOutHz (600–4400 Hz), clickPresence (sqrt*1.35, 0.06–0.95), and thockBias (0.18–0.95).' },
  { stage: 'Decay Time (ms)', windowOrRange: '4 ms RMS windows · 18–92 ms clamp', howItWorks: 'Measures time until windowed RMS drops below 9% of peak impact amplitude (140 ms search cap; 42 ms fallback).' },
  { stage: 'Scratch Factor', windowOrRange: '2400–8200 Hz flatness + ratio', howItWorks: 'Blends spectral flatness * 0.28 + min(0.35, high-band ratio) * 0.24 (clamped 0.05–0.45; silent override 0.07).' },
  { stage: 'Spring Ping Factor', windowOrRange: '1024-pt tail FFT · 16–39 ms @ 44.1 kHz / 16–37 ms @ 48 kHz · 1.5–4.5 kHz', howItWorks: 'Combines narrowband prominence (max(0, (peak/mean - 2.1)*0.055)) + min(0.22, tailMeanRatio*0.28) (clamped 0.05–0.48; 0.08 if <256 tail samples; silent override 0.06).' },
  { stage: 'Polymer Acoustic Fallback', windowOrRange: 'No WAV available', howItWorks: 'Infers f0/bottom/top/click from switch type, polymers (Full Nylon, PA12, POM, PC, PC/Nylon hybrid), long-pole (<=3.65 mm), weight shift, and factory lube.' },
  { stage: 'Real-Time RBJ Biquad DSP', windowOrRange: 'LPF + 5 Peaking + Low-Shelf + Room IR', howItWorks: 'Drives live audio & unified 1.65× spectrum plots via shared RBJ math: lube LPF (14.2→3.2 kHz minus 950 Hz/tape layer; 18 kHz bypassed), tape/PE foam (8.5 dB cap)/plate/keycap/mount peaking, 185 Hz sub-shelf, and normalized convolver Dry/Wet mix (wet capped at 45%, dry = 100% - wet; bypassed = 100% dry / 0% wet) to prevent >100% summing. Plot response adds a <=300 Hz film shelf & clamped 1150 Hz room IR approximation (max(0, wet - 0.04) * 14, pre-compressor).' },
];
