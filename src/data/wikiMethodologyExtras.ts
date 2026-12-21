export interface RatingAxisRow {
  axis: string;
  clamp: string;
  formulaSummary: string;
  compositeWeight: string;
}

export interface ModdedDeltaRow {
  modFactor: string;
  effect: string;
}

export interface PredictionCardItem {
  title: string;
  badge: string;
  howComputed: string;
  thresholds: string;
}

export interface QuizLogicRow {
  component: string;
  points: string;
  rule: string;
}

export const WIKI_RATING_AXES: RatingAxisRow[] = [
  { axis: 'Smoothness', clamp: '38–98', formulaSummary: '85 - 52*scratch - 30*ping + lube(+7) + stem/bot polymer bonus(+2..7) + hyst(+/-3) + HE(+4). Blended 55/45 with Push Feel scorecard when present.', compositeWeight: '30% (32% silent, 22% clicky)' },
  { axis: 'Warmth', clamp: '20–98', formulaSummary: '64*thockBias + 22*(low f0 factor) + 10*(sub-bass+body ratio) + nylon/ink/boba bottom bonus(+7).', compositeWeight: 'max(W, C) = 24% std' },
  { axis: 'Crispness', clamp: '18–98', formulaSummary: '52*clickPresence + 24*(topOutHz/2600) + type/long-pole bonus(+7..14) + Sound scorecard (0–8; +4 default).', compositeWeight: '34% clicky · max(W, C) std' },
  { axis: 'Control', clamp: '40–97', formulaSummary: '62 + 24*(closeness to 60g) + travel window(+11 for 3.2–4.1 mm) - 16*ping. Blended 50/50 with Wobble scorecard when present.', compositeWeight: '24% (20% silent, 26% clicky)' },
  { axis: 'Quietness', clamp: '16–98', formulaSummary: 'Base 94 silent / 66 std / 28 clicky - 26*clickPresence - 0.45*(decayMs-34) + 14*thockBias (non-clicky).', compositeWeight: '34% silent only' },
  { axis: 'Speed', clamp: '35–98', formulaSummary: '92 - 16*(preTravel-1.1) - 11*(totalTravel-3.3) - 0.65*(actForce-38) + linear(+6) + HE(+5).', compositeWeight: 'Used in Gaming & Percentiles' },
  { axis: 'Comfort', clamp: '40–97', formulaSummary: '54 + 26*(closeness to 57g) + travel(>=3.5 mm: +9; else +4) + factory lube(+6) - clicky(-4).', compositeWeight: '14% silent · All-Day Typing' },
  { axis: 'Stock Readiness', clamp: '34–98', formulaSummary: 'Base 84 lubed / 62 dry - 42*scratch - 36*ping + wobble scorecard bonus (up to +14).', compositeWeight: '22% std · 18% clicky' },
];

export const WIKI_OVERALL_NOTES = [
  'Overall Rating blends calibrated community review scores onto SwitchLab’s 100-pt scale: calibratedScore = clamp(36 + (communityScore - 35) * 1.12, 42, 98).',
  'acousticComposite is clamped to 45–97. When a community scorecard exists: Overall = 58% calibratedScore + 42% acousticComposite (42–98). Otherwise Overall = acousticComposite.',
  'Letter Tier Grades: S (>=90) · A+ (84–89) · A (78–83) · B+ (72–77) · B (65–71) · C (<65).',
  'Evidence Priority Badge: audio-waveform > scorecard > force-curve (>=10 non-default pts) > spec-model (defaults: subBody 0.40+thock*0.36, crisp +4, stock +6 when scorecard absent).',
];

export const WIKI_MODDED_DELTAS: ModdedDeltaRow[] = [
  { modFactor: 'Plate Material', effect: 'Shifts from PP (+8 Warmth, -6 Crisp, +4 Quiet) to Brass (-6 Warmth, +8 Crisp, +4 Control, -5 Quiet). Output clamped 10–100 (Speed 15–100).' },
  { modFactor: 'Keycap Profile', effect: 'Tall thick caps (PBT MT3: +6 Warmth, -3 Crisp; ABS SA: +5 Warmth, -2 Crisp) vs. snappy thinner caps (ABS Cherry: -3 Warmth, +5 Crisp).' },
  { modFactor: 'Mount Style', effect: 'Gasket (+4 Warmth, +4 Quiet, -1 Speed) & O-ring vs. Top (+3 Crisp, +3 Control, +2 Speed) & Tray (+4 Crisp, -4 Quiet).' },
  { modFactor: 'Lube, PE Foam & Tape', effect: 'Lube: +12×scratchMult Smooth, +2.5 Warm, +4 Quiet, -5.5×lpfMult Crisp. PE Foam: +4×gainMult Warm, +3.5×gainMult Crisp, -5 Quiet. Tape: +2.2×gainMult/layer Warm, -2/layer Crisp, -1.5/layer Quiet.' },
  { modFactor: 'Springs, Films & Case', effect: 'Spring weight shifts Control/Speed; dual/triple-stage adds +3/+5 Speed (+3 Control); Film (+4 Control, +3 Smooth, +1.5 Crisp, +2 Quiet, +1 Speed); Spring Oil (+3×pingDamp Smooth); Case Foam ((f-0.35)×8 Quiet) & Dampener (+6×(1-wetMult) Quiet, +0.65×subBias Warm); Force-break (+3 Quiet); Stab rattle/tuned (-4 Smooth / +2 Control).' },
];

export const WIKI_PREDICTIONS_LIST: PredictionCardItem[] = [
  {
    title: 'Estimated Loudness (dBA)',
    badge: '38–72 dBA',
    howComputed: 'Base (39 silent / 51 std / 63 clicky) + 10*clickPresence + 2.5 (if <=3.65 mm long-pole) - 3.5*thockBias.',
    thresholds: '<=44 Whisper/Mic-Safe · <=53 Desk-Friendly · <=60 Lively Solo · >60 Loud/Private.',
  },
  {
    title: 'Catalog Peer Percentiles',
    badge: 'Mid-Rank Ties',
    howComputed: 'Binary-searched against same switch type (when >=6 peers exist, else whole catalog) using mid-rank tie handling: (lower + ties*0.5) / N.',
    thresholds: 'Top X% (clamped 1–99; 10 if N<=1) for Smoothness, Warmth, Quietness, Speed; heavier/deeperPitchThanPct (0–100; 50 if N<=1).',
  },
  {
    title: '5-Tier Cost Predictor ($–$$$$$)',
    badge: 'Off by Default',
    howComputed: 'Uses per-switch USD if present (<=0.32 $, <=0.48 $$, <=0.65 $$$, <=0.88 $$$$, else $$$$$) or brand/polymer heuristics, then sums weighted plate/keycap/mount/mod parts.',
    thresholds: 'Combined build score thresholds: <2.6 ($) · <4.4 ($$) · <6.6 ($$$) · <8.9 ($$$$) · >=8.9 ($$$$$).',
  },
  {
    title: 'Curve Shape & Fatigue Class',
    badge: 'Auto-Labeled',
    howComputed: 'Classifies click-bar vs click-jacket, P-bump (>=20% drop), D-bump (>=6 gf), slow-curve (preload >=68% bottom), progressive (k>=12), or linear.',
    thresholds: 'Fatigue: <=50g Feather · <=59g Low-Fatigue · <=67g Balanced · >67g Firm. Also flags Long-Pole (<=3.65 mm) & Speed (<=1.5 mm).',
  },
  {
    title: 'Confidence Score',
    badge: '52–98%',
    howComputed: 'Starts at 52% baseline model and adds stacked evidence bonuses for real verified inputs attached to the switch.',
    thresholds: '+8% Curated Ref · +20% Measured WAV FFT · +16% Measured Force CSV (pts shown only if >0) · +10% Community Scorecard · +5% Non-Placeholder Polymer Specs (cap 98%).',
  },
  {
    title: 'Mod Prescriptions & Sound Words',
    badge: 'Actionable',
    howComputed: 'Suggests Tribosys 3203/Krytox 205g0 if dry & scratch >=16%, Krytox 105 oil if ping >=16%, PE/PC/Tape if f0 >=250 Hz or PC top.',
    thresholds: 'Sound label: silent→muted · clicky→crisp · thockBias>=0.72 or f0<=195→thock · f0>=275 or bot>=780→clack · click>=0.35→marbly · else creamy.',
  },
];

export const WIKI_QUIZ_LOGIC: QuizLogicRow[] = [
  { component: '10-Step Fit Score', points: 'Base 38 · Clamped 30–99', rule: 'Sound (+24 exact / +12 adjacent / -22 muted mismatch), Feel (+20 / +10 silent-red / -18), Weight (<=52 feather, 53–59 light, 60–66 medium, >=67 heavy; +11–12 / -6), Travel (+9–11 / -4–5), Session (+5–9), Material (+8–10), Board (+6–8 / -6 ping), Room (+8–22 / -18 streamer / -34 office clicky), Mod (+5–10 / -6 dry stock), Budget (+6–9 / -5–10), Community >=70 (+round((s-70)/5)) else Overall >=80 (+round((o-76)/4)). Ties break by switch ID.' },
  { component: 'Row 1 · Best Matches (3)', points: 'Top 3 overall', rule: 'Highest deterministic 10-step profile fit scores (ID tie-break) with up to 3 metric-grounded reasons and a type-safe starter mod recipe.' },
  { component: 'Row 2 · Value Picks (3)', points: 'Cost Tier $–$$', rule: 'Filters by feel-type compatibility (allowing silent for linear/quiet goals), blocks clicky in office, and enforces Budget/Value (max tier 1–2) within +-15g bottom-out & 24 pts of #1 (widens to +-22g / 36 pts). Rewards tier savings vs #1 (+14/tier), same tone (+8), rating & lube; diversifies brands with ID tie-break.' },
  { component: 'Row 3 · Calculated Wildcards (3)', points: 'Overall >= 72', rule: 'Three intentional deviations (respecting office quiet rules, ID tie-break): Feel Flip (opposite switch type), Tone Twist (contrasting sound polarity), and Travel/Weight Curve Twist (short-pole or opposite weight). Rerollable!' },
];
