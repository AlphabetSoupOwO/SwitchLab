import type { VisualDemoTopic } from '../components/FeatureVisualDemos';
import type { ModRackState, SoundProfile, SwitchType } from '../types/switch';
import { DEFAULT_MOD_RACK } from './modPresets';

export type WikiChapterId =
  | 'start-here'
  | 'switch-types'
  | 'numbers'
  | 'hardware'
  | 'mods'
  | 'buying'
  | 'troubleshooting'
  | 'using-switchlab'
  | 'data-math';

export interface WikiChapterMeta {
  id: WikiChapterId;
  title: string;
  subtitle: string;
}

export interface WikiTermEntry {
  id: string;
  chapter: WikiChapterId;
  title: string;
  ruleOfThumb: string;
  detail: string;
  demoTopic?: VisualDemoTopic;
  demoLabel?: string;
}

export const WIKI_CHAPTERS: WikiChapterMeta[] = [
  { id: 'start-here', title: '01. Start Here & Anatomy', subtitle: 'How mechanical boards stack together, hot-swap vs. soldered, and board sizes' },
  { id: 'switch-types', title: '02. Feel, Phases & Sound', subtitle: 'Linear, Tactile, Clicky, Silent, keystroke phases, and everyday sound words' },
  { id: 'numbers', title: '03. Numbers, Springs & Plastics', subtitle: 'Grams (gf), travel (mm), spring lengths, switch polymers, and 3-pin vs 5-pin' },
  { id: 'hardware', title: '04. Plates, Keycaps & Mounts', subtitle: 'How case mounts, plate stiffness, and PBT/ABS keycaps shape pitch and flex' },
  { id: 'mods', title: '05. Hearing Mods & Sound Fixes', subtitle: 'Live Before & After audio tests plus lube rules, foams, films, and stabs' },
  { id: 'buying', title: '06. Buying & Compatibility', subtitle: 'Avoid socket mismatches, calculate switch counts, and what tools actually matter' },
  { id: 'troubleshooting', title: '07. Troubleshooting Guide', subtitle: 'Diagnose rattly spacebars, spring ping, hollow echo, mushy tactiles, and chatter' },
  { id: 'using-switchlab', title: '08. Mastering SwitchLab', subtitle: 'Get the most out of Quiz, Float & Glide Modulator, Same-Source Compare, and Playground' },
  { id: 'data-math', title: '09. Data, Math & Ratings', subtitle: 'Exact pipeline, deduplication, quarantine, physics calculus, FFT/DSP, ratings, predictions, and quiz formulas' },
];

export const WIKI_SWITCH_TYPES: Array<{
  type: SwitchType;
  title: string;
  analogy: string;
  bestFor: string;
  switchId: string;
  summary: string;
}> = [
  {
    type: 'linear',
    title: 'Linear',
    analogy: 'Like pressing a smooth elevator button',
    bestFor: 'Fast gaming, rhythmic effortless typing, deep thock/creamy builds',
    switchId: 'gateron-oil-king',
    summary: 'Moves straight down smoothly from top to bottom with zero bump or click in the middle.',
  },
  {
    type: 'tactile',
    title: 'Tactile',
    analogy: 'Like a crisp, quiet camera shutter bump',
    bestFor: 'Typing accuracy, programmers, writers who like physical confirmation',
    switchId: 'gazzew-boba-u4t',
    summary: 'Has a physical bump partway down so your finger clearly feels each keypress without a loud snap.',
  },
  {
    type: 'clicky',
    title: 'Clicky',
    analogy: 'Like clicking a retractable ballpoint pen',
    bestFor: 'Solo rooms for fans of snappy retro typewriter feedback',
    switchId: 'kailh-box-jade',
    summary: 'Combines a noticeable bump with a bright audible click—either a dual-click plastic jacket or a crisp metal click-bar.',
  },
  {
    type: 'silent',
    title: 'Silent',
    analogy: 'Like a cushioned mechanical key built for libraries',
    bestFor: 'Shared offices, open mics, late-night dorms & apartments',
    switchId: 'gazzew-boba-u4-silent',
    summary: 'Uses tiny silicone dampeners inside the stem rails (or housing) to silence both bottom-out and top-out return.',
  },
];

export const WIKI_KEYSTROKE_PHASES: Array<{
  phase: string;
  travelRange: string;
  whatHappens: string;
  soundRole: string;
}> = [
  { phase: '1. Pre-Travel', travelRange: '0.0 – 1.8 mm', whatHappens: 'Stem slides down housing rails compressing the spring.', soundRole: 'Quiet glide—unless dry scratchy plastic rubs.' },
  { phase: '2. Actuation / Bump', travelRange: '~1.5 – 2.2 mm', whatHappens: 'Metal contact leaves touch (key registers); tactiles peak, click-bars snap.', soundRole: 'Clicky click happens here; linears stay silent.' },
  { phase: '3. Bottom-Out', travelRange: '3.2 – 4.0 mm', whatHappens: 'Stem base or long center pole hits the bottom housing floor.', soundRole: 'Main deep thock or sharp clack impact (#1 sound source).' },
  { phase: '4. Top-Out Return', travelRange: 'Back to 0.0 mm', whatHappens: 'Spring pushes stem back up into the top housing roof.', soundRole: 'Brighter upper pop (#2 sound source; dampened by films/nylon).' },
];

export const WIKI_SOUND_WORDS: Array<{ id: SoundProfile; title: string; soundsLike: string; meaning: string }> = [
  { id: 'thock', title: 'Thock', soundsLike: 'Raindrops on hollow wood', meaning: 'Deep, warm, low-pitched sound (~350–650 Hz). Favors soft plates (PP/POM), thick PBT caps, and nylon housings.' },
  { id: 'clack', title: 'Clack', soundsLike: 'Tapping a crisp wooden tile', meaning: 'Bright, sharp, energetic tap (1.1–2.4 kHz). Common on aluminum/brass plates with little foam and long-pole stems.' },
  { id: 'marbly', title: 'Marbly', soundsLike: 'Glass marbles clicking together', meaning: 'Bubbly, rounded, poppy midrange—usually created by a 0.5mm PE foam sheet under switches.' },
  { id: 'creamy', title: 'Creamy', soundsLike: 'Smooth, thick, zero-scratch tap', meaning: 'Cohesive, buttery mid-tone without harsh rattle or squeak, typical of lubed POM/LY switches.' },
  { id: 'crisp', title: 'Crisp', soundsLike: 'Snappy pen click or dry snap', meaning: 'Tight, fast, sharp transient with very little muddy low echo—hallmark of click-bar and rigid tactiles.' },
  { id: 'muted', title: 'Muted', soundsLike: 'Quiet finger tap on a desk mat', meaning: 'Softened, low-volume thud built to avoid bothering roommates or bleeding into microphones.' },
];

export const WIKI_MOD_AUDIO_DEMOS: Array<{
  id: string;
  label: string;
  effectHint: string;
  mods: ModRackState;
}> = [
  {
    id: 'wiki-stock',
    label: '1. Stock (No Mods)',
    effectHint: 'Raw unmodded switch straight out of the tray',
    mods: { ...DEFAULT_MOD_RACK, bypassed: true },
  },
  {
    id: 'wiki-lubed',
    label: '2. Hand-Lubed',
    effectHint: 'Cuts plastic scratch & tames harsh highs',
    mods: { ...DEFAULT_MOD_RACK, bypassed: false, lube205g0: 85, caseFoam: 25 },
  },
  {
    id: 'wiki-pe-foam',
    label: '3. + PE Foam Sheet',
    effectHint: 'Adds lively poppy marbly midrange bounce',
    mods: { ...DEFAULT_MOD_RACK, bypassed: false, peFoam: 90, lube205g0: 55, plateMaterial: 'polycarbonate', mountStyle: 'gasket' },
  },
  {
    id: 'wiki-deep-thock',
    label: '4. + Tape & Case Foam',
    effectHint: 'Deepens voice & deletes hollow case ring',
    mods: { ...DEFAULT_MOD_RACK, bypassed: false, tapeMod: 2, caseFoam: 85, lube205g0: 65, keycapProfile: 'abs-sa', plateMaterial: 'pom' },
  },
  {
    id: 'wiki-crisp-clack',
    label: '5. Crisp Clack (No Foam)',
    effectHint: 'Open aluminum plate, zero foam, crisp top snap',
    mods: { ...DEFAULT_MOD_RACK, bypassed: false, peFoam: 0, caseFoam: 0, tapeMod: 0, lube205g0: 35, plateMaterial: 'aluminum', keycapProfile: 'abs-cherry', mountStyle: 'top' },
  },
  {
    id: 'wiki-whisper',
    label: '6. Studio Whisper',
    effectHint: 'Heavy dampening + O-ring softness for quiet desks',
    mods: { ...DEFAULT_MOD_RACK, bypassed: false, lube205g0: 95, caseFoam: 100, switchFilm: true, plateMaterial: 'pp', mountStyle: 'gasket', forceBreakMod: true },
  },
];

export const WIKI_TERMS: WikiTermEntry[] = [
  {
    id: 'plate-pcb-case',
    chapter: 'start-here',
    title: 'Keycap, Switch, Plate, PCB & Case Stack',
    ruleOfThumb: 'Think of a keyboard like an acoustic guitar body under strings.',
    detail: 'From top to bottom: Keycap -> Switch -> stabilizing Plate -> electronic circuit board (PCB) + Stabilizers -> outer Case. Every layer shifts resonance, stiffness, and pitch.',
    demoTopic: 'plate-material',
    demoLabel: 'See How Plate Materials Sound',
  },
  {
    id: 'hotswap-vs-solder',
    chapter: 'start-here',
    title: 'Hot-Swap Sockets vs. Soldered PCBs',
    ruleOfThumb: 'Beginners should almost always buy "Hot-Swap".',
    detail: 'Hot-swap boards have spring-metal sockets soldered behind each key so switches plug in like LEGO bricks using a $4 puller. Soldered boards melt tin-lead/lead-free solder onto each pin permanently.',
  },
  {
    id: 'stabilizers',
    chapter: 'start-here',
    title: 'Wide Keys & Stabilizers (Spacebar / Enter / Shift)',
    ruleOfThumb: 'Why your spacebar sometimes rattles louder than letter keys.',
    detail: 'Keys 2u and wider (Backspace, Enter, Shift, Spacebar) balance on hidden metal wires called stabilizers ("stabs"). Tuning wires with thick grease eliminates metallic ticking.',
  },
  {
    id: 'force-gf',
    chapter: 'numbers',
    title: 'Weight in Grams (Actuation vs. Bottom-Out)',
    ruleOfThumb: 'A typical laptop key sits near 50–55g bottom-out.',
    detail: 'Actuation force is where the key triggers (~2mm); bottom-out is where your finger lands. 35–48g feels featherlight for gaming, 50–62g is the daily typing sweet spot, and 65g+ cushions heavy typists.',
    demoTopic: 'force-curve',
    demoLabel: 'See How Force Curves Work',
  },
  {
    id: 'travel-long-pole',
    chapter: 'numbers',
    title: 'Key Travel & "Long-Pole" Stems (mm)',
    ruleOfThumb: 'Standard travel is 4.0mm; long-pole stems land cleanly at 3.2–3.6mm.',
    detail: 'Keys trigger halfway down (~2.0mm) so you never need to hammer the floor. Long-pole stems bottom out directly on their extended center pin for a punchier, crisper clack and tighter stability.',
    demoTopic: 'phases',
    demoLabel: 'Watch Slow-Mo Keystroke Phases',
  },
  {
    id: 'polymers',
    chapter: 'numbers',
    title: 'Switch Plastics (Nylon, PC, POM, UHMWPE, POK)',
    ruleOfThumb: 'Treat housings like acoustic wood and stems like slick bearings.',
    detail: 'Nylon housings absorb sharp treble for warm thock. Polycarbonate (PC) lets RGB glow brightly with snappier clack. POM & UHMWPE stems glide smoothly with minimal friction.',
    demoTopic: 'stem-pole',
    demoLabel: 'Watch Internal Stem Demo',
  },
  {
    id: 'pins-3-5',
    chapter: 'numbers',
    title: '3-Pin (Plate Mount) vs. 5-Pin (PCB Mount)',
    ruleOfThumb: '5-pin just means two extra plastic alignment pegs on the underside.',
    detail: 'Modern hot-swap PCBs almost all accept both 5-pin and 3-pin switches. Only older 3-hole PCBs require trimming those two plastic side pegs flush with nail clippers.',
  },
  {
    id: 'mod-lube',
    chapter: 'mods',
    title: 'Switch Lubing (205g0 vs. 3203) — Plus the Tactile Rule',
    ruleOfThumb: 'Thin coats smooth plastic scratch; thick coats ruin tactile bumps if misplaced.',
    detail: 'Brush Krytox 205g0 very thinly (never milky white!) onto linear rails and springs. For TACTILE switches, use lighter Tribosys 3203 on housing rails only and NEVER paint the front tactile legs or contact leaf—or you will erase the bump.',
    demoTopic: 'lube',
    demoLabel: 'Watch Lube Animation',
  },
  {
    id: 'mod-bag-lube',
    chapter: 'mods',
    title: 'Bag-Lubing Springs (GPL 105 Oil)',
    ruleOfThumb: 'Fastest 3-minute upgrade for metallic spring ping.',
    detail: 'Toss 90 dry springs into a small zip bag with 12–15 drops of Krytox GPL 105 oil, trap air inside, and shake gently. Every coil gets an invisible coat that silences ping cleanly.',
  },
  {
    id: 'mod-pe-foam',
    chapter: 'mods',
    title: 'PE Foam Sheet (The "Marbly Pop" Shortcut)',
    ruleOfThumb: 'Instant bouncy midrange resonance for under $5.',
    detail: 'A 0.5mm polyethylene sheet sitting under the switches acts like a tiny drum head, unifying disparate switches into a signature bubbly, marbly voice.',
    demoTopic: 'pe-foam',
    demoLabel: 'Watch PE Foam Demo',
  },
  {
    id: 'mod-tape-case',
    chapter: 'mods',
    title: 'Tempest Painter’s Tape & Case Foam',
    ruleOfThumb: 'Stops empty plastic echo and adds low-mid fullness.',
    detail: '1–3 layers of low-tack painter’s tape on the PCB underside reflect bright pops and thicken voice, while Poron/EVA foam or loose Poly-fil inside the bottom cavity kills hollow case ring. (Avoid masking tape over bare battery connectors on wireless boards.)',
    demoTopic: 'tape-case',
    demoLabel: 'Watch Tape & Case Demo',
  },
  {
    id: 'mod-films',
    chapter: 'mods',
    title: 'Switch Films (Housing Tightness)',
    ruleOfThumb: 'Like weather-stripping sealing loose top-housing wobble.',
    detail: 'Thin 0.125–0.15mm Poron/Deskeys or polycarbonate gaskets sit between top and bottom housing halves—stopping stem rattle on older molds (Cherry/JWK) and tightening return snap. Skip films on ultra-tight molds (HMX, Gazzew) so clips aren’t stressed.',
    demoTopic: 'switch-film',
    demoLabel: 'Watch Switch Film Demo',
  },
  {
    id: 'mod-force-break',
    chapter: 'mods',
    title: 'Force-Break Mod (Metal Case Ping Killer)',
    ruleOfThumb: 'Tiny tape squares around screw holes stop metallic ringing instantly.',
    detail: 'On 2-piece aluminum keyboards, metal-on-metal screw contact resonates like a tuning fork. Placing 1–2 small squares of electrical or painter’s tape next to each screw decouples the halves cleanly.',
  },
  {
    id: 'step-quiz',
    chapter: 'using-switchlab',
    title: '01 · Preferences Calibration & 10-Step Quiz',
    ruleOfThumb: 'Anchor numbers to a keyboard you already own, then take the Quiz.',
    detail: 'Open Preferences in the toolbar to set your current keyboard feel as a baseline. Then run Switch Finder for tailored picks plus Value alternatives and Wildcards.',
  },
  {
    id: 'step-repo',
    chapter: 'using-switchlab',
    title: '02 · Repository Pop-Out & 2-Column Sound Modulator',
    ruleOfThumb: 'Scroll effortlessly, click any switch card, and tune mods live.',
    detail: 'Search by brand, polymer, weight, or sound profile. Clicking any card opens its center inspector with live stem pressing, independent Acoustic Spectrum + Sliders columns, Ratings, and Cost Tiers ($–$$$$$).',
  },
  {
    id: 'step-compare',
    chapter: 'using-switchlab',
    title: '03 · Side-by-Side Compare, Same-Source & Blind Test',
    ruleOfThumb: 'Never let different room microphones fool your ears.',
    detail: 'Load up to 6 slots (A–F), toggle "Same Source" to match recording hardware rigs, click "Tune" on any slot for custom per-switch mods, or run Blind Test to pick purely by sound.',
    demoTopic: 'same-source',
    demoLabel: 'Why Recording Source Matters',
  },
  {
    id: 'step-playground',
    chapter: 'using-switchlab',
    title: '04 · Live Typing Playground, Switchle & Beatmaker',
    ruleOfThumb: 'Type full sentences, test against room noise, or play Switchle daily.',
    detail: 'Type on your physical keyboard with zero latency, layer procedural rain/office room masking to verify loudness, solve the daily Switchle acoustic puzzle, or sequence custom switch beats.',
  },
];
